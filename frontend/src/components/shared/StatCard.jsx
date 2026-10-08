import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function StatCard({
  title,
  value,
  icon: Icon,
  variant = 'default',
}) {
  const variantStyles = {
    default: {
      icon: 'text-primary',
      iconBg: 'bg-primary/10',
      iconBorder: 'border-primary/10',
      glow: 'group-hover:shadow-primary/10',
      indicator: 'bg-primary',
    },

    success: {
      icon: 'text-success',
      iconBg: 'bg-success/10',
      iconBorder: 'border-success/10',
      glow: 'group-hover:shadow-success/10',
      indicator: 'bg-success',
    },

    warning: {
      icon: 'text-warning',
      iconBg: 'bg-warning/10',
      iconBorder: 'border-warning/10',
      glow: 'group-hover:shadow-warning/10',
      indicator: 'bg-warning',
    },

    destructive: {
      icon: 'text-destructive',
      iconBg: 'bg-destructive/10',
      iconBorder: 'border-destructive/10',
      glow: 'group-hover:shadow-destructive/10',
      indicator: 'bg-destructive',
    },
  };

  const styles =
    variantStyles[variant] ||
    variantStyles.default;

  return (
    <Card
      className={`
        group
        relative
        overflow-hidden
        border-border/70
        bg-card
        shadow-sm
        transition-all
        duration-300
        ease-out
        hover:-translate-y-1
        hover:shadow-xl
        ${styles.glow}
      `}
    >
      {/* =====================================================
          ÉLÉMENT DÉCORATIF
      ===================================================== */}

      <div
        className={`
          pointer-events-none
          absolute
          -right-8
          -top-8
          h-24
          w-24
          rounded-full
          blur-2xl
          opacity-0
          transition-opacity
          duration-500
          group-hover:opacity-100
          ${styles.iconBg}
        `}
      />

      {/* Petite ligne supérieure */}

      <div
        className={`
          absolute
          left-0
          right-0
          top-0
          h-[2px]
          origin-left
          scale-x-0
          transition-transform
          duration-500
          group-hover:scale-x-100
          ${styles.indicator}
        `}
      />

      {/* =====================================================
          HEADER
      ===================================================== */}

      <CardHeader
        className="
          relative
          flex
          flex-row
          items-center
          justify-between
          space-y-0
          pb-3
        "
      >
        <CardTitle
          className="
            max-w-[75%]
            truncate
            text-sm
            font-medium
            text-muted-foreground
            transition-colors
            duration-300
            group-hover:text-foreground
          "
        >
          {title}
        </CardTitle>

        {Icon && (
          <div
            className={`
              relative
              flex
              h-10
              w-10
              shrink-0
              items-center
              justify-center
              rounded-xl
              border
              shadow-sm
              transition-all
              duration-300
              group-hover:scale-110
              group-hover:rotate-3
              ${styles.iconBg}
              ${styles.iconBorder}
            `}
          >
            {/* cercle décoratif */}

            <div
              className={`
                absolute
                inset-0
                rounded-xl
                opacity-0
                transition-opacity
                duration-300
                group-hover:opacity-100
                ${styles.iconBg}
              `}
            />

            <Icon
              className={`
                relative
                z-10
                h-5
                w-5
                transition-transform
                duration-300
                ${styles.icon}
              `}
            />
          </div>
        )}
      </CardHeader>

      {/* =====================================================
          CONTENU
      ===================================================== */}

      <CardContent className="relative pb-5">
        <div
          className="
            text-2xl
            font-extrabold
            tracking-tight
            tabular-nums
            text-foreground
            transition-transform
            duration-300
            group-hover:translate-x-0.5
          "
        >
          {value}
        </div>

        <div className="mt-2 flex items-center gap-2">
          <span
            className={`
              h-1.5
              w-1.5
              rounded-full
              ${styles.indicator}
            `}
          />

          <p className="text-xs text-muted-foreground">
            Données temps réel
          </p>
        </div>
      </CardContent>
    </Card>
  );
}