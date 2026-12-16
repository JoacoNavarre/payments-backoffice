"use client";
import MenuIcon from "@mui/icons-material/Menu";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { useState } from "react";

const WIDTH = 248;

function Brand() {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 2.5, py: 2.25 }}>
      <Box
        aria-hidden
        sx={{
          width: 28,
          height: 28,
          borderRadius: 1.5,
          bgcolor: "primary.main",
          color: "primary.contrastText",
          display: "grid",
          placeItems: "center",
          fontWeight: 800,
          fontSize: 14,
        }}
      >
        P
      </Box>
      <Typography sx={{ fontWeight: 700 }}>Payments Backoffice</Typography>
    </Box>
  );
}

export function AppShell({
  nav,
  account,
  children,
}: {
  nav: React.ReactNode;
  account: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const content = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Brand />
      <Box component="nav" aria-label="Main" sx={{ flex: 1, px: 1.5 }}>
        {nav}
      </Box>
      <Box sx={{ p: 2, borderTop: 1, borderColor: "divider" }}>{account}</Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh" }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{ display: { md: "none" }, borderBottom: 1, borderColor: "divider" }}
      >
        <Toolbar>
          <IconButton edge="start" aria-label="Open navigation" onClick={() => setOpen(true)}>
            <MenuIcon />
          </IconButton>
          <Typography sx={{ fontWeight: 700, ml: 1 }}>Payments Backoffice</Typography>
        </Toolbar>
      </AppBar>
      <Drawer
        variant="temporary"
        open={open}
        onClose={() => setOpen(false)}
        // Close after following a link in the mobile drawer.
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        sx={{ display: { md: "none" }, "& .MuiDrawer-paper": { width: WIDTH } }}
      >
        {content}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": { width: WIDTH, boxSizing: "border-box" },
        }}
      >
        {content}
      </Drawer>
      <Box
        component="main"
        sx={{ flex: 1, minWidth: 0, px: { xs: 2, md: 4 }, pt: { xs: 10, md: 4 }, pb: 6 }}
      >
        <Box sx={{ maxWidth: 1200, mx: "auto" }}>{children}</Box>
      </Box>
    </Box>
  );
}
