
import { useEffect } from "react";

let modalesAbiertas = 0;

export function useBloqueoScrollModal(activa: boolean) {
    useEffect(() => {
        if (!activa) return;

        modalesAbiertas += 1;

        document.documentElement.classList.add("modal-abierta");
        document.body.classList.add("modal-abierta");

        return () => {
            modalesAbiertas = Math.max(0, modalesAbiertas - 1);

            if (modalesAbiertas === 0) {
                document.documentElement.classList.remove("modal-abierta");
                document.body.classList.remove("modal-abierta");
            }
        };
    }, [activa]);
}
