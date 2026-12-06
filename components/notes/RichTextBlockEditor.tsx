"use client";

import {
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  EraserIcon,
  HighlighterIcon,
  ListBulletsIcon,
  TextBIcon,
  TextHThreeIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useCallback, useEffect, useRef, useState } from "react";

import { sanitizeRichHtml } from "@/components/notes/rich-text-utils";
import { cn } from "@/helpers/classname-helper";

type RichTextBlockEditorProps = {
  blockId: string;
  updatedAt?: string;
  content?: string;
  autoFocus?: boolean;
  onUpdate: (patch: { content?: string }) => void;
};

type ActiveFormats = {
  heading: boolean;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  highlight: boolean;
  unorderedList: boolean;
};

const EMPTY_FORMATS: ActiveFormats = {
  heading: false,
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  highlight: false,
  unorderedList: false,
};

function findAncestorTag(
  node: Node | null,
  tagName: string,
  root: HTMLElement,
): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== root) {
    if (
      current.nodeType === Node.ELEMENT_NODE &&
      (current as HTMLElement).tagName.toUpperCase() === tagName
    ) {
      return current as HTMLElement;
    }
    current = current.parentNode;
  }
  return null;
}

function unwrapElement(el: HTMLElement) {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) {
    parent.insertBefore(el.firstChild, el);
  }
  parent.removeChild(el);
}

const MAX_HISTORY = 50;
const UNDO_DEBOUNCE_MS = 350;

function placeCaretAtEnd(el: HTMLElement) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function safeQueryCommandState(command: string): boolean {
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
}

export default function RichTextBlockEditor({
  blockId,
  updatedAt,
  content,
  autoFocus,
  onUpdate,
}: RichTextBlockEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedContentRef = useRef<string>(sanitizeRichHtml(content ?? ""));
  const hasAutoFocusedRef = useRef(false);
  const lastContentSyncRef = useRef<string>("");
  const prevBlockIdRef = useRef<string>(blockId);
  const historyRef = useRef<{ stack: string[]; index: number }>({
    stack: [sanitizeRichHtml(content ?? "")],
    index: 0,
  });

  const [isFocused, setIsFocused] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [activeFormats, setActiveFormats] =
    useState<ActiveFormats>(EMPTY_FORMATS);

  const syncHistoryFlags = useCallback(() => {
    const { stack, index } = historyRef.current;
    setCanUndo(index > 0);
    setCanRedo(index < stack.length - 1);
  }, []);

  const pushHistory = useCallback(
    (html: string) => {
      const history = historyRef.current;
      if (history.stack[history.index] === html) {
        return;
      }
      const nextStack = history.stack.slice(0, history.index + 1);
      nextStack.push(html);
      if (nextStack.length > MAX_HISTORY) {
        nextStack.shift();
      }
      historyRef.current = {
        stack: nextStack,
        index: nextStack.length - 1,
      };
      syncHistoryFlags();
    },
    [syncHistoryFlags],
  );

  const commitCurrentBeforeMutation = useCallback(() => {
    if (undoDebounceRef.current) {
      clearTimeout(undoDebounceRef.current);
      undoDebounceRef.current = null;
    }
    const el = editorRef.current;
    if (!el) return;
    const currentHtml = sanitizeRichHtml(el.innerHTML);
    if (currentHtml !== historyRef.current.stack[historyRef.current.index]) {
      pushHistory(currentHtml);
    }
  }, [pushHistory]);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = sanitizeRichHtml(content ?? "");
    const syncKey = `${blockId}:${updatedAt ?? ""}:${content ?? ""}`;

    if (prevBlockIdRef.current !== blockId) {
      prevBlockIdRef.current = blockId;
      if (undoDebounceRef.current) {
        clearTimeout(undoDebounceRef.current);
        undoDebounceRef.current = null;
      }
      historyRef.current = { stack: [sanitized], index: 0 };
      setCanUndo(false);
      setCanRedo(false);
      lastContentSyncRef.current = syncKey;
      if (el.innerHTML !== sanitized) {
        el.innerHTML = sanitized;
      }
      lastSavedContentRef.current = sanitized;
      return;
    }

    if (
      document.activeElement !== el &&
      lastContentSyncRef.current !== syncKey
    ) {
      lastContentSyncRef.current = syncKey;
      const isExternalChange = sanitized !== lastSavedContentRef.current;
      const currentHistoryHtml =
        historyRef.current.stack[historyRef.current.index];
      if (sanitized !== currentHistoryHtml) {
        if (el.innerHTML !== sanitized) {
          el.innerHTML = sanitized;
        }
        lastSavedContentRef.current = sanitized;
        if (isExternalChange) {
          pushHistory(sanitized);
        }
      } else {
        if (el.innerHTML !== sanitized) {
          el.innerHTML = sanitized;
        }
        lastSavedContentRef.current = sanitized;
      }
    }
  }, [blockId, updatedAt, content, pushHistory]);

  useEffect(() => {
    if (autoFocus && !hasAutoFocusedRef.current) {
      hasAutoFocusedRef.current = true;
      editorRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (undoDebounceRef.current) {
        clearTimeout(undoDebounceRef.current);
      }
    };
  }, []);

  const updateActiveFormats = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || document.activeElement !== editor) {
      setActiveFormats(EMPTY_FORMATS);
      return;
    }

    const selection = window.getSelection();
    const anchorNode = selection?.anchorNode ?? null;
    const focusNode = selection?.focusNode ?? null;
    const inEditor = Boolean(anchorNode && editor.contains(anchorNode));

    const headingByAncestor = inEditor
      ? Boolean(findAncestorTag(anchorNode, "H3", editor))
      : false;
    let headingByCommand = false;
    try {
      headingByCommand =
        document.queryCommandValue("formatBlock").toLowerCase() === "h3";
    } catch {
      headingByCommand = false;
    }

    const highlight =
      inEditor &&
      Boolean(
        findAncestorTag(anchorNode, "MARK", editor) ||
          findAncestorTag(focusNode, "MARK", editor),
      );

    const next: ActiveFormats = {
      heading: headingByAncestor || headingByCommand,
      bold: safeQueryCommandState("bold"),
      italic: safeQueryCommandState("italic"),
      underline: safeQueryCommandState("underline"),
      strikeThrough: safeQueryCommandState("strikeThrough"),
      highlight,
      unorderedList: safeQueryCommandState("insertUnorderedList"),
    };

    setActiveFormats((prev) =>
      prev.heading === next.heading &&
      prev.bold === next.bold &&
      prev.italic === next.italic &&
      prev.underline === next.underline &&
      prev.strikeThrough === next.strikeThrough &&
      prev.highlight === next.highlight &&
      prev.unorderedList === next.unorderedList
        ? prev
        : next,
    );
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    document.addEventListener("selectionchange", updateActiveFormats);
    return () => {
      document.removeEventListener("selectionchange", updateActiveFormats);
    };
  }, [isFocused, updateActiveFormats]);

  const saveContentNow = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const el = editorRef.current;
    if (!el) return;
    const nextHtml = sanitizeRichHtml(el.innerHTML);
    if (nextHtml !== lastSavedContentRef.current) {
      lastSavedContentRef.current = nextHtml;
      onUpdate({ content: nextHtml });
    }
  }, [onUpdate]);

  const scheduleSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      saveContentNow();
    }, 600);
  }, [saveContentNow]);

  function ensureEditorFocus(): HTMLDivElement | null {
    const editor = editorRef.current;
    if (!editor) return null;
    if (document.activeElement !== editor) {
      editor.focus();
    }
    return editor;
  }

  function performUndo() {
    if (undoDebounceRef.current) {
      clearTimeout(undoDebounceRef.current);
      undoDebounceRef.current = null;
    }
    const el = ensureEditorFocus();
    if (!el) return;

    const currentHtml = sanitizeRichHtml(el.innerHTML);
    if (currentHtml !== historyRef.current.stack[historyRef.current.index]) {
      pushHistory(currentHtml);
    }

    if (historyRef.current.index <= 0) return;

    historyRef.current.index -= 1;
    const targetHtml = historyRef.current.stack[historyRef.current.index];
    el.innerHTML = targetHtml;
    placeCaretAtEnd(el);
    syncHistoryFlags();
    updateActiveFormats();
    saveContentNow();
  }

  function performRedo() {
    if (undoDebounceRef.current) {
      clearTimeout(undoDebounceRef.current);
      undoDebounceRef.current = null;
    }
    const el = ensureEditorFocus();
    if (!el) return;

    if (historyRef.current.index >= historyRef.current.stack.length - 1) return;

    historyRef.current.index += 1;
    const targetHtml = historyRef.current.stack[historyRef.current.index];
    el.innerHTML = targetHtml;
    placeCaretAtEnd(el);
    syncHistoryFlags();
    updateActiveFormats();
    saveContentNow();
  }

  function runCommand(command: string, value?: string) {
    const editor = ensureEditorFocus();
    if (!editor) return;
    commitCurrentBeforeMutation();
    document.execCommand(command, false, value);
    pushHistory(sanitizeRichHtml(editor.innerHTML));
    updateActiveFormats();
    scheduleSave();
  }

  function toggleHeading() {
    const editor = ensureEditorFocus();
    if (!editor) return;
    commitCurrentBeforeMutation();
    const selection = window.getSelection();
    const anchor = selection?.anchorNode ?? null;
    const isHeading =
      Boolean(anchor && findAncestorTag(anchor, "H3", editor)) ||
      activeFormats.heading;
    document.execCommand("formatBlock", false, isHeading ? "p" : "h3");
    pushHistory(sanitizeRichHtml(editor.innerHTML));
    updateActiveFormats();
    scheduleSave();
  }

  function unwrapMarksInSelection(editor: HTMLElement, range: Range): boolean {
    const toUnwrap = new Set<HTMLElement>();
    const startMark = findAncestorTag(range.startContainer, "MARK", editor);
    const endMark = findAncestorTag(range.endContainer, "MARK", editor);
    if (startMark) toUnwrap.add(startMark);
    if (endMark) toUnwrap.add(endMark);

    for (const mark of Array.from(editor.querySelectorAll("mark"))) {
      if (range.intersectsNode(mark)) {
        toUnwrap.add(mark);
      }
    }

    if (toUnwrap.size === 0) return false;

    for (const mark of toUnwrap) {
      unwrapElement(mark);
    }

    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
    return true;
  }

  function toggleHighlight() {
    const editor = ensureEditorFocus();
    if (!editor) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;

    commitCurrentBeforeMutation();
    if (unwrapMarksInSelection(editor, range)) {
      pushHistory(sanitizeRichHtml(editor.innerHTML));
      updateActiveFormats();
      scheduleSave();
      return;
    }

    if (range.collapsed) return;

    const fragment = range.extractContents();
    for (const nested of Array.from(fragment.querySelectorAll("mark"))) {
      unwrapElement(nested);
    }

    const mark = document.createElement("mark");
    mark.appendChild(fragment);
    range.insertNode(mark);
    editor.normalize();

    const nextRange = document.createRange();
    nextRange.selectNodeContents(mark);
    selection.removeAllRanges();
    selection.addRange(nextRange);

    pushHistory(sanitizeRichHtml(editor.innerHTML));
    updateActiveFormats();
    scheduleSave();
  }

  function clearFormatting() {
    const editor = ensureEditorFocus();
    if (!editor) return;

    commitCurrentBeforeMutation();
    document.execCommand("removeFormat");

    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      if (editor.contains(range.commonAncestorContainer)) {
        unwrapMarksInSelection(editor, range);
      }
    }

    pushHistory(sanitizeRichHtml(editor.innerHTML));
    updateActiveFormats();
    scheduleSave();
  }

  function handleInput() {
    const el = editorRef.current;
    if (!el) return;
    if (
      el.childNodes.length === 1 &&
      el.firstChild?.nodeName === "BR" &&
      (el.textContent ?? "") === ""
    ) {
      el.innerHTML = "";
    }
    updateActiveFormats();
    scheduleSave();

    if (undoDebounceRef.current) {
      clearTimeout(undoDebounceRef.current);
    }
    undoDebounceRef.current = setTimeout(() => {
      undoDebounceRef.current = null;
      const currentEl = editorRef.current;
      if (!currentEl) return;
      pushHistory(sanitizeRichHtml(currentEl.innerHTML));
    }, UNDO_DEBOUNCE_MS);
  }

  function handleBlur() {
    if (undoDebounceRef.current) {
      clearTimeout(undoDebounceRef.current);
      undoDebounceRef.current = null;
      const el = editorRef.current;
      if (el) {
        pushHistory(sanitizeRichHtml(el.innerHTML));
      }
    }
    setIsFocused(false);
    setActiveFormats(EMPTY_FORMATS);
    saveContentNow();
    const el = editorRef.current;
    if (el && lastSavedContentRef.current === "") {
      el.innerHTML = "";
    }
  }

  function handleCut() {
    commitCurrentBeforeMutation();
    setTimeout(() => {
      const el = editorRef.current;
      if (el) {
        pushHistory(sanitizeRichHtml(el.innerHTML));
      }
    }, 0);
  }

  function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const files = e.clipboardData?.files;
    const text = e.clipboardData?.getData("text/plain") ?? "";
    if (files && files.length > 0 && !text) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (text) {
      commitCurrentBeforeMutation();
      document.execCommand("insertText", false, text);
      const el = editorRef.current;
      if (el) {
        pushHistory(sanitizeRichHtml(el.innerHTML));
      }
      scheduleSave();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (
      (e.metaKey || e.ctrlKey) &&
      !e.altKey &&
      e.key.toLowerCase() === "z" &&
      !e.shiftKey
    ) {
      e.preventDefault();
      e.stopPropagation();
      performUndo();
      return;
    }

    if (
      (e.metaKey || e.ctrlKey) &&
      !e.altKey &&
      ((e.key.toLowerCase() === "z" && e.shiftKey) ||
        e.key.toLowerCase() === "y")
    ) {
      e.preventDefault();
      e.stopPropagation();
      performRedo();
      return;
    }

    if (e.key === "Backspace" || e.key === "Delete") {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        if (!range.collapsed) {
          commitCurrentBeforeMutation();
        }
      }
    }

    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "h") {
      e.preventDefault();
      toggleHighlight();
    }
  }

  const toolbarBtnClass = (active: boolean, isHighlighter = false) =>
    cn(
      "flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8",
      active
        ? isHighlighter
          ? "bg-amber-4 text-amber-12"
          : "bg-grayscale-12 text-grayscale-1"
        : "text-grayscale-10 hover:bg-grayscale-3 hover:text-grayscale-12 dark:hover:bg-white/[0.08]",
    );

  return (
    <div
      className="group/text flex flex-col gap-2.5"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        role="toolbar"
        aria-label="Formato de texto"
        className="mx-auto inline-flex w-fit max-w-full flex-wrap items-center justify-center gap-0.5 rounded-lg border border-[var(--card-divider)] bg-[var(--card-shell-bg)] p-0.5 opacity-80 transition-opacity duration-150 group-focus-within/text:opacity-100 group-hover/block:opacity-100 dark:bg-[#131312]"
      >
        <button
          type="button"
          title="Subtítulo"
          aria-label="Subtítulo"
          aria-pressed={activeFormats.heading}
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggleHeading}
          className={toolbarBtnClass(activeFormats.heading)}
        >
          <TextHThreeIcon size={14} weight="bold" aria-hidden />
        </button>

        <button
          type="button"
          title="Negrita (Ctrl+B)"
          aria-label="Negrita"
          aria-pressed={activeFormats.bold}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("bold")}
          className={toolbarBtnClass(activeFormats.bold)}
        >
          <TextBIcon size={14} weight="bold" aria-hidden />
        </button>

        <button
          type="button"
          title="Cursiva (Ctrl+I)"
          aria-label="Cursiva"
          aria-pressed={activeFormats.italic}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("italic")}
          className={toolbarBtnClass(activeFormats.italic)}
        >
          <TextItalicIcon size={14} weight="bold" aria-hidden />
        </button>

        <button
          type="button"
          title="Subrayado (Ctrl+U)"
          aria-label="Subrayado"
          aria-pressed={activeFormats.underline}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("underline")}
          className={toolbarBtnClass(activeFormats.underline)}
        >
          <TextUnderlineIcon size={14} weight="bold" aria-hidden />
        </button>

        <button
          type="button"
          title="Tachado"
          aria-label="Tachado"
          aria-pressed={activeFormats.strikeThrough}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("strikeThrough")}
          className={toolbarBtnClass(activeFormats.strikeThrough)}
        >
          <TextStrikethroughIcon size={14} weight="bold" aria-hidden />
        </button>

        <button
          type="button"
          title="Resaltar (Ctrl+Shift+H)"
          aria-label="Resaltar"
          aria-pressed={activeFormats.highlight}
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggleHighlight}
          className={toolbarBtnClass(activeFormats.highlight, true)}
        >
          <HighlighterIcon size={14} weight="bold" aria-hidden />
        </button>

        <button
          type="button"
          title="Lista con viñetas"
          aria-label="Lista con viñetas"
          aria-pressed={activeFormats.unorderedList}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("insertUnorderedList")}
          className={toolbarBtnClass(activeFormats.unorderedList)}
        >
          <ListBulletsIcon size={14} weight="bold" aria-hidden />
        </button>

        <button
          type="button"
          title="Limpiar formato"
          aria-label="Limpiar formato"
          onMouseDown={(e) => e.preventDefault()}
          onClick={clearFormatting}
          className={toolbarBtnClass(false)}
        >
          <EraserIcon size={14} weight="bold" aria-hidden />
        </button>

        <span
          className="mx-0.5 h-4 w-px bg-[var(--card-divider)]"
          aria-hidden
        />

        <button
          type="button"
          title="Deshacer (Ctrl+Z)"
          aria-label="Deshacer"
          disabled={!canUndo}
          onMouseDown={(e) => e.preventDefault()}
          onClick={performUndo}
          className={cn(
            toolbarBtnClass(false),
            "disabled:pointer-events-none disabled:opacity-35",
          )}
        >
          <ArrowUUpLeftIcon size={14} weight="bold" aria-hidden />
        </button>

        <button
          type="button"
          title="Rehacer (Ctrl+Shift+Z)"
          aria-label="Rehacer"
          disabled={!canRedo}
          onMouseDown={(e) => e.preventDefault()}
          onClick={performRedo}
          className={cn(
            toolbarBtnClass(false),
            "disabled:pointer-events-none disabled:opacity-35",
          )}
        >
          <ArrowUUpRightIcon size={14} weight="bold" aria-hidden />
        </button>
      </div>

      {/* biome-ignore lint/a11y/useSemanticElements: contentEditable rich text editor requires a div with role="textbox" */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        tabIndex={0}
        role="textbox"
        aria-multiline="true"
        aria-label="Texto de la celda"
        data-placeholder="Escribí notas o ideas acá..."
        onFocus={() => {
          setIsFocused(true);
          updateActiveFormats();
        }}
        onBlur={handleBlur}
        onInput={handleInput}
        onCut={handleCut}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        className="rich-note-editor min-h-20 w-full text-[13.5px] leading-relaxed text-grayscale-12 outline-none break-words"
      />
    </div>
  );
}
