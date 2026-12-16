"use client";
import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "media" },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#3730A3" },
        background: { default: "#F4F5F7", paper: "#FFFFFF" },
        divider: "rgba(15, 23, 42, 0.09)",
      },
    },
    dark: {
      palette: {
        primary: { main: "#A5B4FC" },
        background: { default: "#0B0D12", paper: "#13161D" },
        divider: "rgba(255, 255, 255, 0.08)",
      },
    },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h1: { fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.01em" },
    h2: { fontSize: "1rem", fontWeight: 600 },
    overline: { fontWeight: 600, letterSpacing: "0.06em", lineHeight: 1.6 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { textTransform: "none", fontWeight: 600 } },
    },
    MuiPaper: { defaultProps: { variant: "outlined" } },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, whiteSpace: "nowrap" },
        root: { fontVariantNumeric: "tabular-nums" },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
  },
});
