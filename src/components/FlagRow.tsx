"use client";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions";

type Flag = { key: string; description: string; enabled: boolean; rollout: number; updatedBy: string; updatedAt: string };

export function FlagRow({
  flag,
  action,
  readOnly,
}: {
  flag: Flag;
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  readOnly: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as FormState);
  const [enabled, setEnabled] = useState(flag.enabled);
  const [rollout, setRollout] = useState(flag.rollout);

  // Sync with fresh server data after a save (or someone else's change).
  const [synced, setSynced] = useState({ enabled: flag.enabled, rollout: flag.rollout });
  if (synced.enabled !== flag.enabled || synced.rollout !== flag.rollout) {
    setSynced({ enabled: flag.enabled, rollout: flag.rollout });
    setEnabled(flag.enabled);
    setRollout(flag.rollout);
  }

  const dirty = enabled !== flag.enabled || rollout !== flag.rollout;
  const sliderId = `rollout-${flag.key}`;

  return (
    <Box component="form" action={formAction} sx={{ p: 2.5 }}>
      <input type="hidden" name="key" value={flag.key} />
      <input type="hidden" name="rollout" value={rollout} />
      <Stack direction={{ xs: "column", md: "row" }} spacing={{ xs: 2, md: 4 }} sx={{ alignItems: { md: "center" } }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 14, fontWeight: 600 }}>
            {flag.key}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {flag.description}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Last change by {flag.updatedBy}
          </Typography>
        </Box>
        <FormControlLabel
          control={
            <Switch
              name="enabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              disabled={readOnly}
              slotProps={{ input: { "aria-label": `Enable ${flag.key}` } }}
            />
          }
          label={enabled ? "On" : "Off"}
          sx={{ minWidth: 80 }}
        />
        <Box sx={{ width: { xs: "100%", md: 200 } }}>
          <Typography id={sliderId} variant="caption" color="text.secondary">
            Rollout {rollout}%
          </Typography>
          <Slider
            value={rollout}
            onChange={(_, v) => setRollout(v as number)}
            step={5}
            min={0}
            max={100}
            disabled={readOnly || !enabled}
            aria-labelledby={sliderId}
            size="small"
          />
        </Box>
        {!readOnly && (
          <Box sx={{ minWidth: 96, textAlign: { md: "right" } }}>
            <Button type="submit" variant={dirty ? "contained" : "outlined"} disabled={!dirty} loading={pending} size="small">
              Save
            </Button>
            <Typography
              variant="caption"
              role="status"
              sx={{ display: "block", minHeight: 20, color: state.status === "error" ? "error.main" : "text.secondary" }}
            >
              {!dirty && state.status !== "idle" ? state.message : ""}
            </Typography>
          </Box>
        )}
      </Stack>
    </Box>
  );
}
