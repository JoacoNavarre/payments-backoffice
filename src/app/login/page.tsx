import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import { signInAs } from "@/app/actions";
import { RoleChip } from "@/components/RoleChip";
import { DEMO_USERS } from "@/lib/demo-users";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Box sx={{ minHeight: "100dvh", display: "grid", placeItems: "center", p: 2 }}>
      <Paper sx={{ p: { xs: 3, sm: 4 }, width: "100%", maxWidth: 440 }}>
        <Typography variant="h1" gutterBottom>
          Sign in
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Demo accounts. Each role sees and can do different things.
        </Typography>
        <Stack spacing={1.5}>
          {DEMO_USERS.map((user) => (
            <form key={user.email} action={signInAs}>
              <input type="hidden" name="email" value={user.email} />
              <Suspense>
                {searchParams.then((sp) =>
                  typeof sp.next === "string" ? <input type="hidden" name="next" value={sp.next} /> : null,
                )}
              </Suspense>
              <Button
                type="submit"
                variant="outlined"
                fullWidth
                sx={{ justifyContent: "space-between", textAlign: "left", py: 1.5, px: 2, gap: 2 }}
              >
                <span>
                  <Typography component="span" sx={{ display: "block", fontWeight: 600, color: "text.primary" }}>
                    {user.name}
                  </Typography>
                  <Typography component="span" variant="body2" color="text.secondary" sx={{ display: "block", fontWeight: 400 }}>
                    {user.blurb}
                  </Typography>
                </span>
                <RoleChip role={user.role} />
              </Button>
            </form>
          ))}
        </Stack>
      </Paper>
    </Box>
  );
}
