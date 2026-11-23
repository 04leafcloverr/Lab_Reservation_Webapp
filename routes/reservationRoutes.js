const express = require("express");
const router = express.Router();
const rc = require("../controllers/reservationController");
 
router.get("/api/reservations", rc.getLabReservations);
router.get("/api/reservations/mine", rc.getMyReservations);
router.get("/api/maintenance", rc.getMaintenanceSeats);
router.post("/api/reservations", rc.createReservation);
router.post("/api/reservations/walkin", rc.createWalkInReservation);
router.patch("/api/reservations/:id", rc.updateReservation);
router.delete("/api/reservations/:id", rc.cancelReservation);
router.patch("/api/reservations/:id/seat", rc.adminEditReservation);
router.post("/api/maintenance/toggle", rc.toggleMaintenance);
 
module.exports = router;