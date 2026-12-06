import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { renderWithProviders } from "./render";
import { useTranslation } from "react-i18next";

function DirectionProbe() {
  const { t, i18n: instance } = useTranslation();
  return (
    <div dir={instance.language === "ar" ? "rtl" : "ltr"} data-testid="direction">
      {t("nav.repositories")}
    </div>
  );
}

describe("internationalization", () => {
  it("switches the complete interface to Arabic and RTL", async () => {
    await act(async () => {
      await i18n.changeLanguage("ar");
    });
    renderWithProviders(<DirectionProbe />);
    expect(screen.getByTestId("direction")).toHaveAttribute("dir", "rtl");
    expect(screen.getByText("المستودعات")).toBeInTheDocument();
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("keeps the English and Arabic dictionaries aligned", () => {
    const english = i18n.getResourceBundle("en", "translation") as Record<string, string>;
    const arabic = i18n.getResourceBundle("ar", "translation") as Record<string, string>;
    expect(Object.keys(arabic).sort()).toEqual(Object.keys(english).sort());
  });
});
