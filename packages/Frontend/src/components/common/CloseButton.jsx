import { X } from "lucide-react";
import "./CloseButton.css";

// The X close button used everywhere: it spins a quarter turn when you hover it.
// label is what screen readers say, like "Close favorites".
export function CloseButton({ onClick, label = "Close", className = "" }) {
    return (
        <button
            type="button"
            className={`close-x ${className}`}
            aria-label={label}
            onClick={onClick}
        >
            <X />
        </button>
    );
}

export default CloseButton;