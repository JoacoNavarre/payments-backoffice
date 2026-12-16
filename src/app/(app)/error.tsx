"use client";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
      <Alert severity="error">Something went wrong loading this page.</Alert>
      <Button variant="outlined" onClick={reset}>
        Try again
      </Button>
    </Stack>
  );
}
