"use client";
import SearchIcon from "@mui/icons-material/Search";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useEffect, useRef, useState } from "react";
import { PAYMENT_METHODS, TX_STATUSES } from "@/db/schema";
import { METHOD_LABEL, STATUS_LABEL } from "@/lib/labels";
import { useQueryUpdater } from "./useQueryUpdater";

export function TransactionFilters() {
  const { params, update, pending } = useQueryUpdater();
  const [q, setQ] = useState(params.get("q") ?? "");
  const first = useRef(true);

  // Debounce the search box so we don't hit the server on every keystroke.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => update({ q: q.trim() || null }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const status = params.get("status") ?? "";
  const method = params.get("method") ?? "";
  const hasFilters = Boolean(q || status || method);

  return (
    <div>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ mb: 1 }}>
        <TextField
          size="small"
          label="Search"
          placeholder="ID, customer email or merchant"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ flex: 1, minWidth: 0 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField
          select
          size="small"
          label="Status"
          value={status}
          onChange={(e) => update({ status: e.target.value || null })}
          sx={{ minWidth: 190 }}
        >
          <MenuItem value="">All statuses</MenuItem>
          {TX_STATUSES.map((s) => (
            <MenuItem key={s} value={s}>
              {STATUS_LABEL[s]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Method"
          value={method}
          onChange={(e) => update({ method: e.target.value || null })}
          sx={{ minWidth: 170 }}
        >
          <MenuItem value="">All methods</MenuItem>
          {PAYMENT_METHODS.map((m) => (
            <MenuItem key={m} value={m}>
              {METHOD_LABEL[m]}
            </MenuItem>
          ))}
        </TextField>
        {hasFilters && (
          <Button
            onClick={() => {
              setQ("");
              update({ q: null, status: null, method: null });
            }}
          >
            Clear
          </Button>
        )}
      </Stack>
      <LinearProgress aria-hidden sx={{ height: 2, visibility: pending ? "visible" : "hidden" }} />
    </div>
  );
}
