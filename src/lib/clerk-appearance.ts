import type { Appearance } from "@clerk/types";

export const clerkAppearance: Appearance = {
  elements: {
    modalBackdrop: {
      backgroundColor: "rgba(0, 0, 0, 0.5)",
    },
    modalContent: {
      borderRadius: "1rem",
      backgroundColor: "white",
    },
    rootBox: {
      boxSizing: "border-box",
      width: "fit-content",
    },
    card: {
      boxShadow: "none",
      fontFamily: "inherit",
      fontSize: "16px",
      border: "none",
      padding: "2.375rem 2rem 1.5rem 2rem",
    },
    headerTitle: {
      fontSize: "20px",
      fontWeight: "600",
      textAlign: "start",
      color: "#000000",
    },
    headerSubtitle: {
      fontSize: "16px",
      textAlign: "start",
      color: "#000000A6",
    },
    socialButtonsBlockButton: {
      border: "1px solid #E5E7EB",
      borderRadius: "4px",
      boxShadow: "none",
      height: "44px",
      fontWeight: "500",
      fontSize: "14px",
    },
    formFieldLabel: {
      fontSize: "13px",
      fontWeight: "500",
      color: "#000000",
      marginBottom: "-4px",
    },
    formFieldInput: {
      borderRadius: "0.375rem",
      border: "1px solid #E5E7EB",
      padding: "10px 12px",
      fontSize: "14px",
      height: "44px",
    },
    formButtonPrimary: {
      backgroundColor: "#0169ff",
      color: "white",
      borderRadius: "6px",
      fontWeight: "600",
      fontSize: "14px",
      height: "36px",
      marginTop: "-16px",
      padding: "10px 20px",
      transition: "background-color 0.3s ease",
      "&:hover": {
        backgroundColor: "#0155d4",
      },
    },
    footer: {
      fontSize: "14px",
      textAlign: "center",
    },
    footerActionLink: {
      color: "#0169ff",
      fontWeight: "500",
    },
    identityPreview: {
      border: "1px solid #E5E7EB",
      borderRadius: "4px",
      padding: "8px",
      fontSize: "14px",
    },
    identityPreviewText: {
      fontWeight: 700,
    },
  },
  layout: {
    socialButtonsPlacement: "top",
    showOptionalFields: false,
  },
  variables: {
    colorPrimary: "#0169ff",
    colorBackground: "#ffffff",
    fontFamily: "inherit",
    colorText: "#4a495c",
    spacingUnit: "1rem",
  },
};
