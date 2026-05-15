import { AlertCircle } from "lucide-react";

export function Disclaimer() {
  return (
    <div className="w-full bg-muted/30 border-t py-3 px-4 mt-auto">
      <div className="container mx-auto flex items-center justify-center sm:justify-end gap-2 text-xs text-muted-foreground">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span className="text-center sm:text-right">
          This app provides emotional support and guidance but is not a replacement for professional mental health care.
        </span>
      </div>
    </div>
  );
}
