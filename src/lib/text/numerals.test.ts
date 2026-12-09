import { expect, it } from "vitest";
import { arabicDigits } from "./numerals";

it("converts to Arabic-Indic digits", () => {
  expect(arabicDigits(153)).toBe("١٥٣");
  expect(arabicDigits(604)).toBe("٦٠٤");
});
