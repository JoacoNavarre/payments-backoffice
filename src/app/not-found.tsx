import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

export default function NotFound() {
  return (
    <Box sx={{ minHeight: "60dvh", display: "grid", placeItems: "center", textAlign: "center", p: 2 }}>
      <div>
        <Typography variant="h1" gutterBottom>
          Not found
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          This page or record doesn&apos;t exist.
        </Typography>
        <Button href="/" variant="outlined">
          Back to overview
        </Button>
      </div>
    </Box>
  );
}
