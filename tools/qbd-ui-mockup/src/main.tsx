import "@mantine/core/styles.css";
import "./app.css";
import { createTheme, MantineProvider } from "@mantine/core";
import { createRoot } from "react-dom/client";
import App from "./App";

const theme = createTheme({
  primaryColor: "brand",
  colors: {
    brand: ["#eef1ff", "#dce3ff", "#b7c4ff", "#8da1ff", "#6b84fe", "#5270fd", "#3b5bfd", "#2d49e0", "#2540c8", "#1a35b0"],
  },
  defaultRadius: "md",
  fontFamily: '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif',
  headings: { fontFamily: '"Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif', fontWeight: "650" },
  respectReducedMotion: true,
});

createRoot(document.getElementById("root")!).render(
  <MantineProvider theme={theme}>
    <App />
  </MantineProvider>,
);
