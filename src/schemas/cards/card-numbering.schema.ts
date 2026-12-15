import { z } from "zod";
import { MAX_CARD_NUMBER } from "@/logic/card-numbering";

export const AvailableCardNumbersSchema = z.object({
  quantity: z
    .number({ invalid_type_error: "Escribe una cantidad válida." })
    .int("La cantidad debe ser un número entero.")
    .min(1, "La cantidad debe ser mayor que cero.")
    .max(MAX_CARD_NUMBER, `La cantidad no puede superar ${MAX_CARD_NUMBER}.`),
});

export type AvailableCardNumbersInput = z.infer<
  typeof AvailableCardNumbersSchema
>;
