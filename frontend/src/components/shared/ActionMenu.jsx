import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { createPortal } from 'react-dom';

import { Button } from '@/components/ui/button';
import { MoreVertical } from 'lucide-react';

export function ActionMenu({
  items = [],
  onOpenChange,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const [position, setPosition] = useState({
    top: 0,
    left: 0,
  });

  /**
   * ---------------------------------------------------------
   * Fermer le menu
   * ---------------------------------------------------------
   */
  const closeMenu = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  /**
   * ---------------------------------------------------------
   * Calcul de la position du menu
   *
   * On utilise fixed + getBoundingClientRect().
   * Le menu est donc indépendant du tableau et de ses
   * overflow-x-auto / overflow-hidden.
   * ---------------------------------------------------------
   */
  const calculatePosition = useCallback(() => {
    const trigger = triggerRef.current;

    if (!trigger) {
      return;
    }

    const rect = trigger.getBoundingClientRect();

    const MENU_WIDTH = 176; // w-44
    const MENU_HEIGHT_ESTIMATE =
      Math.min(items.length * 40 + 8, 240);

    const GAP = 6;
    const SCREEN_PADDING = 8;

    let left = rect.right - MENU_WIDTH;

    /**
     * Protection bord droit
     */
    if (
      left + MENU_WIDTH >
      window.innerWidth - SCREEN_PADDING
    ) {
      left =
        window.innerWidth -
        MENU_WIDTH -
        SCREEN_PADDING;
    }

    /**
     * Protection bord gauche
     */
    if (left < SCREEN_PADDING) {
      left = SCREEN_PADDING;
    }

    /**
     * Par défaut : ouverture vers le bas
     */
    let top = rect.bottom + GAP;

    /**
     * Si le menu ne tient pas en bas,
     * on l'ouvre au-dessus du bouton.
     */
    if (
      top + MENU_HEIGHT_ESTIMATE >
      window.innerHeight - SCREEN_PADDING
    ) {
      top =
        rect.top -
        MENU_HEIGHT_ESTIMATE -
        GAP;
    }

    /**
     * Protection bord supérieur
     */
    if (top < SCREEN_PADDING) {
      top = SCREEN_PADDING;
    }

    setPosition({
      top: Math.round(top),
      left: Math.round(left),
    });
  }, [items.length]);

  /**
   * ---------------------------------------------------------
   * OUVERTURE
   * ---------------------------------------------------------
   */
  const toggle = useCallback(
    (event) => {
      event.preventDefault();
      event.stopPropagation();

      setIsOpen((previous) => {
        const next = !previous;

        if (next) {
          /**
           * Le bouton existe déjà dans le DOM,
           * donc on peut calculer sa position.
           */
          requestAnimationFrame(() => {
            calculatePosition();
          });
        }

        onOpenChange?.(next);

        return next;
      });
    },
    [calculatePosition, onOpenChange]
  );

  /**
   * ---------------------------------------------------------
   * Recalcul lorsque le menu est ouvert
   * ---------------------------------------------------------
   */
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const updatePosition = () => {
      calculatePosition();
    };

    /**
     * Important :
     * le menu doit rester attaché au bouton lorsque
     * l'utilisateur fait défiler le tableau / la page.
     */
    window.addEventListener(
      'resize',
      updatePosition
    );

    window.addEventListener(
      'scroll',
      updatePosition,
      true
    );

    updatePosition();

    return () => {
      window.removeEventListener(
        'resize',
        updatePosition
      );

      window.removeEventListener(
        'scroll',
        updatePosition,
        true
      );
    };
  }, [isOpen, calculatePosition]);

  /**
   * ---------------------------------------------------------
   * Clic extérieur
   * ---------------------------------------------------------
   */
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      const trigger =
        triggerRef.current;

      const menu =
        menuRef.current;

      if (
        trigger &&
        trigger.contains(event.target)
      ) {
        return;
      }

      if (
        menu &&
        menu.contains(event.target)
      ) {
        return;
      }

      closeMenu();
    };

    document.addEventListener(
      'pointerdown',
      handlePointerDown
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        handlePointerDown
      );
    };
  }, [isOpen, closeMenu]);

  /**
   * ---------------------------------------------------------
   * ESC
   * ---------------------------------------------------------
   */
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeMenu();

        triggerRef.current?.focus();
      }
    };

    document.addEventListener(
      'keydown',
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, [isOpen, closeMenu]);

  /**
   * ---------------------------------------------------------
   * Exécuter une action
   * ---------------------------------------------------------
   */
  const handleItemClick = (
    event,
    item
  ) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      item?.onClick?.();
    } finally {
      closeMenu();
    }
  };

  return (
    <>
      {/* =====================================================
          BOUTON
      ===================================================== */}

      <div className="inline-flex">
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          className="
            h-9
            w-9
            rounded-lg
            transition-all
            duration-200
            hover:bg-accent
            hover:text-foreground
            active:scale-95
            focus-visible:ring-2
            focus-visible:ring-ring
          "
        >
          <MoreVertical className="h-4 w-4" />
          <span className="sr-only">
            Ouvrir le menu d'actions
          </span>
        </Button>
      </div>

      {/* =====================================================
          MENU
          Rendu directement dans body
      ===================================================== */}

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: `${position.top}px`,
              left: `${position.left}px`,
            }}
            className="
              z-[99999]
              w-44
              overflow-hidden
              rounded-xl
              border
              border-border
              bg-card
              shadow-2xl
              ring-1
              ring-black/5
              animate-in
              fade-in-0
              zoom-in-95
              duration-150
            "
          >
            {items.length === 0 ? (
              <div className="px-3 py-3 text-sm text-muted-foreground">
                Aucune action disponible.
              </div>
            ) : (
              <div className="p-1">
                {items.map(
                  (item, index) => {
                    const Icon =
                      item.icon;

                    return (
                      <button
                        key={
                          item.key ??
                          `${item.label}-${index}`
                        }
                        type="button"
                        role="menuitem"
                        onClick={(event) =>
                          handleItemClick(
                            event,
                            item
                          )
                        }
                        disabled={
                          item.disabled
                        }
                        className={`
                          flex
                          w-full
                          items-center
                          gap-2
                          rounded-lg
                          px-3
                          py-2.5
                          text-left
                          text-sm
                          font-medium
                          transition-all
                          duration-150
                          outline-none
                          hover:bg-accent
                          focus:bg-accent
                          active:scale-[0.98]
                          disabled:pointer-events-none
                          disabled:opacity-50
                          ${
                            item.destructive
                              ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
                              : 'text-foreground'
                          }
                        `}
                      >
                        {Icon && (
                          <Icon className="h-4 w-4 shrink-0" />
                        )}

                        <span className="truncate">
                          {item.label}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}