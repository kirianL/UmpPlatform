"use client";

import { TrashIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";

import { useState } from "react";
import Button from "@/components/public/Button";
import Modal from "@/components/public/Modal";

interface ConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "default";
  onConfirm: () => void | Promise<void>;
  isLoading?: boolean;
}

export default function ConfirmModal({
  open,
  onOpenChange,
  title = "Confirmar acción",
  description,
  confirmText = "Eliminar",
  cancelText = "Cancelar",
  variant = "danger",
  onConfirm,
  isLoading = false,
}: ConfirmModalProps) {
  const [internalLoading, setInternalLoading] = useState(false);

  const handleConfirm = async () => {
    try {
      setInternalLoading(true);
      await onConfirm();
      onOpenChange(false);
    } finally {
      setInternalLoading(false);
    }
  };

  const isExecuting = isLoading || internalLoading;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      className="max-w-md"
    >
      <div className="flex flex-col items-center px-1 py-2 text-center">
        <div
          className={`mb-3 flex size-10 items-center justify-center rounded-xl border ${
            variant === "danger"
              ? "border-red-6 bg-red-3 text-red-9"
              : "border-orange-6 bg-orange-3 text-orange-9"
          }`}
        >
          {variant === "danger" ? (
            <TrashIcon size={20} weight="bold" />
          ) : (
            <WarningCircleIcon size={20} weight="bold" />
          )}
        </div>

        <p className="mb-6 font-sans text-[13px] leading-relaxed text-grayscale-11">
          {description}
        </p>

        <div className="flex w-full items-center justify-end gap-2.5 border-t border-grayscale-4 pt-3">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={() => onOpenChange(false)}
            disabled={isExecuting}
          >
            {cancelText}
          </Button>

          <Button
            type="button"
            className={`flex-1 ${
              variant === "danger"
                ? "border-transparent bg-red-9 text-white hover:bg-red-10"
                : ""
            }`}
            onClick={handleConfirm}
            disabled={isExecuting}
          >
            {isExecuting ? "Procesando..." : confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
