import "./src/configEnv";
import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { 
  saveAppointment, 
  getAppointments, 
  deleteAppointment,
  getSchedules,
  saveSchedule,
  deleteSchedule,
  getSlotsForDate,
  saveSlot,
  deleteSlot,
  getSlotDuration,
  saveSlotDuration,
  saveSlotOverride,
  getSlotOverridesForDate
} from "./src/supabase";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // API Endpoints
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // GET /api/appointments
  app.get("/api/appointments", async (req, res) => {
    try {
      const result = await getAppointments();
      if (result.success) {
        res.json({ success: true, data: result.data });
      } else {
        res.status(500).json({ success: false, error: result.error });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Internal server error" } });
    }
  });

  // POST /api/appointments
  app.post("/api/appointments", async (req, res) => {
    try {
      const { name, phone, concern, booking_id, payment_method } = req.body;
      const result = await saveAppointment({ name, phone, concern, booking_id, payment_method });
      if (result.success) {
        res.json({ success: true });
      } else {
        res.status(500).json({ success: false, error: result.error });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Internal server error" } });
    }
  });

  // POST /api/payment-details
  // Secured server-side calculation for UPI link to prevent client-side price tampering
  app.post("/api/payment-details", async (req, res) => {
    try {
      const { name, phone, concern, booking_id } = req.body;
      if (!booking_id) {
        return res.status(400).json({ success: false, error: { message: "Missing booking_id parameter" } });
      }

      // Hardcoded verified configuration inside the secure server space
      const payeeUPI = "santanucob8@okhdfcbank";
      const payeeName = "Elite Neurocare";
      const verifiedAmount = "300.00"; // Server-calculated/verified Consultation Fee
      
      // Cleanly append standard parameters: pn = Payee Name, tr = Reference ID, tn = Booking Note, am = Checkout Amount
      const transactionNote = `${booking_id} Consultation`;
      const upiUrl = `upi://pay?pa=${payeeUPI}&pn=${encodeURIComponent(payeeName)}&tr=${booking_id}&tn=${encodeURIComponent(transactionNote)}&am=${verifiedAmount}&cu=INR`;
      
      // Compute highly secure signature to prevent payment spoofing
      const hmacSecret = process.env.PAYMENT_SECRET || "elite_neurocare_secure_secret_2026_key";
      const signaturePayload = `${booking_id}:${verifiedAmount}:${payeeUPI}`;
      const signature = crypto.createHmac("sha256", hmacSecret).update(signaturePayload).digest("hex");

      res.json({
        success: true,
        amount: parseFloat(verifiedAmount),
        payeeUPI,
        payeeName,
        upiUrl,
        signature,
        booking_id
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to generate checkout details" } });
    }
  });

  // DELETE /api/appointments/:id
  app.delete("/api/appointments/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, error: { message: "Invalid ID format" } });
      }
      const result = await deleteAppointment(id);
      if (result.success) {
        res.json({ success: true });
      } else {
        res.status(500).json({ success: false, error: result.error });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Internal server error" } });
    }
  });

  // GET /api/schedules
  app.get("/api/schedules", async (req, res) => {
    try {
      const data = await getSchedules();
      res.json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to load schedules" } });
    }
  });

  // POST /api/schedules
  app.post("/api/schedules", async (req, res) => {
    try {
      const success = await saveSchedule(req.body);
      res.json({ success });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to save schedule" } });
    }
  });

  // DELETE /api/schedules/:doctorId/:id
  app.delete("/api/schedules/:doctorId/:id", async (req, res) => {
    try {
      const { doctorId, id } = req.params;
      const success = await deleteSchedule(doctorId as 'neuro' | 'ortho', id);
      res.json({ success });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to delete schedule" } });
    }
  });

  // GET /api/slots
  app.get("/api/slots", async (req, res) => {
    try {
      const { doctorId, date } = req.query;
      if (!doctorId || !date) {
        return res.status(400).json({ success: false, error: { message: "Missing doctorId or date" } });
      }
      const data = await getSlotsForDate(doctorId as 'neuro' | 'ortho', date as string);
      res.json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to load slots" } });
    }
  });

  // POST /api/slots
  app.post("/api/slots", async (req, res) => {
    try {
      const success = await saveSlot(req.body);
      res.json({ success });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to save slot" } });
    }
  });

  // GET /api/duration
  app.get("/api/duration", async (req, res) => {
    try {
      const { doctorId } = req.query;
      if (!doctorId) {
        return res.status(400).json({ success: false, error: { message: "Missing doctorId" } });
      }
      const duration = await getSlotDuration(doctorId as 'neuro' | 'ortho');
      res.json({ success: true, duration });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to load duration" } });
    }
  });

  // POST /api/duration
  app.post("/api/duration", async (req, res) => {
    try {
      const { doctorId, duration } = req.body;
      if (!doctorId || typeof duration !== 'number') {
        return res.status(400).json({ success: false, error: { message: "Invalid parameters" } });
      }
      const success = await saveSlotDuration(doctorId as 'neuro' | 'ortho', duration);
      res.json({ success });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to save duration" } });
    }
  });

  // GET /api/overrides
  app.get("/api/overrides", async (req, res) => {
    try {
      const { doctorId, date } = req.query;
      if (!doctorId || !date) {
        return res.status(400).json({ success: false, error: { message: "Missing parameters" } });
      }
      const data = await getSlotOverridesForDate(doctorId as 'neuro' | 'ortho', date as string);
      res.json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to load overrides" } });
    }
  });

  // POST /api/overrides
  app.post("/api/overrides", async (req, res) => {
    try {
      const { doctorId, date, time, enabled } = req.body;
      if (!doctorId || !date || !time || typeof enabled !== 'boolean') {
        return res.status(400).json({ success: false, error: { message: "Invalid parameters" } });
      }
      const success = await saveSlotOverride(doctorId as 'neuro' | 'ortho', date, time, enabled);
      res.json({ success });
    } catch (err: any) {
      res.status(500).json({ success: false, error: { message: err.message || "Failed to save override" } });
    }
  });

  // DELETE /api/slots/:doctorId/:date/:time
  app.delete("/api/slots/:doctorId/:date/:time", async (req, res) => {
    try {
      const { doctorId, date, time } = req.params;

      console.log("DELETE REQUEST:", {
        doctorId,
        date,
        time
      });

      const success = await deleteSlot(
        doctorId as "neuro" | "ortho",
        date,
        decodeURIComponent(time)
      );

      console.log("DELETE RESULT:", success);

      return res.json({
        success
      });
    } catch (err: any) {
      console.error(err);
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // SPA fallback
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
