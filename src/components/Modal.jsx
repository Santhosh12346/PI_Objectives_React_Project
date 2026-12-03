import { useEffect, useRef } from "react";

/* A native <dialog> controlled by the `open` prop. */
export default function Modal({ open, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      {open ? <div className="modal">{children}</div> : null}
    </dialog>
  );
}
