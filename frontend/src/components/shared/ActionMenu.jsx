import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { MoreVertical } from 'lucide-react';

export function ActionMenu({ items }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  // Ferme le menu si on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative flex justify-end" ref={menuRef}>
      <Button 
        variant="ghost" 
        size="icon" 
        onClick={() => setIsOpen(!isOpen)}
        className="h-8 w-8"
      >
        <MoreVertical className="w-4 h-4" />
      </Button>
      
      {isOpen && (
        <div className="absolute right-0 top-8 z-50 w-40 rounded-md border border-border bg-card shadow-md overflow-hidden">
          {items.map((item, index) => (
            <button
              key={index}
              onClick={() => {
                item.onClick();
                setIsOpen(false); // Ferme le menu après l'action
              }}
              // On utilise la couleur destructive si l'action est dangereuse (ex: archiver)
              className={`flex w-full items-center gap-2 px-3 py-2 text-sm text-right hover:bg-accent transition-colors ${
                item.destructive ? 'text-destructive hover:bg-destructive/10' : 'text-foreground'
              }`}
            >
              {item.icon && <item.icon className="w-4 h-4" />}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}