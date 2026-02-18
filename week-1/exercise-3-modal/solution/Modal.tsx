import React, { useEffect, useRef, useCallback, useId } from 'react';
import ReactDOM from 'react-dom';
import './Modal.css';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface ModalProps {
  /** Whether the modal is currently visible */
  isOpen: boolean;
  /** Callback fired when the modal should close */
  onClose: () => void;
  /** Modal title displayed in the header */
  title?: string;
  /** Modal size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Whether clicking the backdrop closes the modal (default: true) */
  closeOnBackdrop?: boolean;
  /** Whether pressing Escape closes the modal (default: true) */
  closeOnEscape?: boolean;
  /** Modal content */
  children: React.ReactNode;
}

// ============================================================================
// FOCUSABLE ELEMENTS SELECTOR
// ============================================================================

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// ============================================================================
// COMPOUND COMPONENT PARTS
// ============================================================================

/**
 * Modal.Header — Renders the modal header section
 */
function ModalHeader({ children }: { children: React.ReactNode }) {
  return <div className="modal-header">{children}</div>;
}

/**
 * Modal.Body — Renders the modal body/content section
 */
function ModalBody({ children }: { children: React.ReactNode }) {
  return <div className="modal-body">{children}</div>;
}

/**
 * Modal.Footer — Renders the modal footer with actions
 */
function ModalFooter({ children }: { children: React.ReactNode }) {
  return <div className="modal-footer">{children}</div>;
}

// ============================================================================
// MAIN MODAL COMPONENT
// ============================================================================

/**
 * Production-ready Modal component using React Portal
 *
 * Features:
 * - React Portal rendering (avoids z-index issues)
 * - Escape key to close
 * - Click outside (backdrop) to close
 * - Focus trap (Tab stays within modal)
 * - Body scroll lock
 * - ARIA accessibility attributes
 * - Return focus to trigger element on close
 * - Compound component pattern (Modal.Header, Modal.Body, Modal.Footer)
 * - Multiple size variants
 *
 * @example
 * ```tsx
 * <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Confirm">
 *   <Modal.Body>Are you sure?</Modal.Body>
 *   <Modal.Footer>
 *     <button onClick={onConfirm}>Yes</button>
 *   </Modal.Footer>
 * </Modal>
 * ```
 */
function Modal({
  isOpen,
  onClose,
  title,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  children,
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const titleId = useId();

  // ==========================================================================
  // ESCAPE KEY HANDLER
  // ==========================================================================

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose, closeOnEscape]);

  // ==========================================================================
  // BODY SCROLL LOCK
  // ==========================================================================

  useEffect(() => {
    if (!isOpen) return;

    // Save the current overflow style
    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    // Calculate scrollbar width to prevent layout shift
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = `${scrollbarWidth}px`;

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [isOpen]);

  // ==========================================================================
  // FOCUS MANAGEMENT
  // ==========================================================================

  useEffect(() => {
    if (!isOpen) return;

    // Store the currently focused element to restore later
    previousActiveElement.current = document.activeElement as HTMLElement;

    // Focus the first focusable element inside the modal
    const focusFirstElement = () => {
      if (modalRef.current) {
        const focusable =
          modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          // If no focusable elements, focus the modal itself
          modalRef.current.focus();
        }
      }
    };

    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(focusFirstElement);

    // Return focus to trigger element on close
    return () => {
      if (previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    };
  }, [isOpen]);

  // ==========================================================================
  // FOCUS TRAP
  // ==========================================================================

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key !== 'Tab' || !modalRef.current) return;

      const focusableElements =
        modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);

      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        // Shift + Tab: Move focus backwards
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: Move focus forwards
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    },
    []
  );

  // ==========================================================================
  // BACKDROP CLICK HANDLER
  // ==========================================================================

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // Only close if the backdrop itself was clicked (not modal content)
      if (closeOnBackdrop && e.target === e.currentTarget) {
        onClose();
      }
    },
    [closeOnBackdrop, onClose]
  );

  // ==========================================================================
  // RENDER
  // ==========================================================================

  // Don't render anything if not open
  if (!isOpen) return null;

  const modalContent = (
    <div
      className="modal-backdrop"
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        ref={modalRef}
        className={`modal-container modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
      >
        {/* Modal Header */}
        {title && (
          <div className="modal-header">
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            <button
              className="modal-close-button"
              onClick={onClose}
              aria-label="Close modal"
              type="button"
            >
              ✕
            </button>
          </div>
        )}

        {/* Modal Content (children) */}
        {children}
      </div>
    </div>
  );

  // Render via Portal to avoid z-index / overflow issues
  return ReactDOM.createPortal(modalContent, document.body);
}

// ============================================================================
// ATTACH COMPOUND COMPONENTS
// ============================================================================

Modal.Header = ModalHeader;
Modal.Body = ModalBody;
Modal.Footer = ModalFooter;

export default Modal;
