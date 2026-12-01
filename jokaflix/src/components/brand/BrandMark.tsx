import Image from "next/image";
import mark from "../../assets/jokaflix-mark.png";

type BrandMarkProps = {
  className?: string;
  size?: number;
  priority?: boolean;
};

export default function BrandMark({ className = "", size = 50, priority = false }: BrandMarkProps) {
  return (
    <span className={`brand-mark ${className}`.trim()} aria-hidden="true">
      <Image className="brand-mark-default" src={mark} alt="" width={size} height={size} loading={priority ? "eager" : undefined} />
    </span>
  );
}
