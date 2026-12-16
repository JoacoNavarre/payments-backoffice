import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "No access" };

export default function ForbiddenPage() {
  return (
    <Box sx={{ minHeight: "100dvh", display: "grid", placeItems: "center", p: 2 }}>
      <Paper sx={{ p: 4, maxWidth: 420 }}>
        <Typography variant="h1" gutterBottom>
          You don&apos;t have access
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Your role can&apos;t open this page. Ask an admin if you need it.
        </Typography>
        <Button href="/" variant="contained">
          Back to overview
        </Button>
      </Paper>
    </Box>
  );
}
