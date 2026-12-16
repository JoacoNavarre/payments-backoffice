"use client";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/actions";
import { formatMoney, parseMoneyToCents } from "@/lib/money";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

const toInput = (cents: number) =>
  new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);

export function RefundForm({ action, refundable, currency }: { action: Action; refundable: number; currency: string }) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as FormState);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the form once per successful submit (React's "adjust state on change" pattern).
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.status === "success") {
      setAmount("");
      setReason("");
    }
  }

  const cents = parseMoneyToCents(amount);
  const localError =
    amount && cents === null
      ? "Enter an amount like 1.500,00"
      : cents !== null && cents > refundable
        ? `Up to ${formatMoney(refundable, currency)}`
        : undefined;
  const fieldErrors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const canSubmit = cents !== null && cents > 0 && !localError && reason.trim().length >= 3 && !pending;

  return (
    <form ref={formRef} action={formAction} noValidate>
      <Stack spacing={2}>
        <TextField
          label="Amount"
          name="amount"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={!!(localError ?? fieldErrors.amount)}
          helperText={localError ?? fieldErrors.amount ?? `Up to ${formatMoney(refundable, currency)}`}
          slotProps={{
            input: {
              startAdornment: <InputAdornment position="start">$</InputAdornment>,
              endAdornment: (
                <InputAdornment position="end">
                  <Button size="small" onClick={() => setAmount(toInput(refundable))}>
                    Full
                  </Button>
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField
          label="Reason"
          name="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={!!fieldErrors.reason}
          helperText={fieldErrors.reason ?? "Stored in the audit log"}
          multiline
          minRows={2}
        />
        {state.status === "error" && !Object.keys(fieldErrors).length && (
          <Alert severity="error" role="alert">
            {state.message}
          </Alert>
        )}
        {state.status === "success" && (
          <Alert severity="success" role="status">
            {state.message}
          </Alert>
        )}
        <Button variant="contained" disabled={!canSubmit} loading={pending} onClick={() => setConfirming(true)}>
          Review refund
        </Button>
      </Stack>

      <Dialog open={confirming} onClose={() => setConfirming(false)} aria-labelledby="confirm-refund-title">
        <DialogTitle id="confirm-refund-title">Refund {cents !== null ? formatMoney(cents, currency) : ""}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The customer gets the money back on their original payment method. This can&apos;t be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirming(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              setConfirming(false);
              formRef.current?.requestSubmit();
            }}
          >
            Issue refund
          </Button>
        </DialogActions>
      </Dialog>
    </form>
  );
}
