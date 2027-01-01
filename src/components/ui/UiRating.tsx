import { Rating, RatingItem } from '@ui-sdk/react/rating';
import { Star } from 'lucide-react';

export interface UiRatingProps {
  value: number;
  onValueChange: (value: number) => void;
  max?: number;
  disabled?: boolean;
  readOnly?: boolean;
  'aria-label'?: string;
  className?: string;
}

export function UiRating({
  value,
  onValueChange,
  max = 5,
  disabled,
  readOnly,
  className = '',
  ...aria
}: UiRatingProps) {
  return (
    <Rating
      aria-label={aria['aria-label'] ?? 'Chọn số sao đánh giá'}
      value={value}
      max={max}
      disabled={disabled}
      readOnly={readOnly}
      getValueLabel={(v) => `${v} sao`}
      onValueChange={(next) => {
        if (typeof next === 'number') onValueChange(next);
      }}
      className={`inline-flex items-center gap-1 ${className}`}
    >
      <RatingItem className="relative inline-flex p-1 cursor-pointer transition-transform hover:scale-110 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50">
        {({ fill }) => (
          <Star
            aria-hidden="true"
            className={`w-7 h-7 transition-colors ${
              fill >= 0.5
                ? 'fill-[var(--ap-blue)] text-[var(--ap-blue)]'
                : 'text-[var(--ap-border-strong)]'
            }`}
          />
        )}
      </RatingItem>
    </Rating>
  );
}
