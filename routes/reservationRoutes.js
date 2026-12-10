const {requireAuth,requireAdmin,requireManager,reauthenticate} = require("../middleware/auth");
const v = require("../middleware/validation");
const privilegedReauth = (req,res,next) => ['Admin','Manager'].includes(req.session.user.role) ? reauthenticate()(req,res,next) : next();
const express = require("express");
const router = express.Router();
const rc = require("../controllers/reservationController");


 
router.get("/api/reservations", requireAuth, v.validate("query", {labNumber:v.integer(1,3),date:v.date}), rc.getLabReservations);
router.get("/api/reservations/mine", requireAuth, rc.getMyReservations);
router.get("/api/maintenance", requireAuth, v.validate("query", {labNumber:v.integer(1,3)}), rc.getMaintenanceSeats);
router.post("/api/reservations", requireAuth, v.validate("body", {...v.booking}), rc.createReservation);
router.post("/api/reservations/walkin", requireAdmin, v.validate("body", {...v.booking,walkInFirstName:v.name,walkInLastName:v.name,walkInStudentId:v.studentId,walkInStudentEmail:v.email}), rc.createWalkInReservation);
router.patch("/api/reservations/:id", requireAuth, v.validate("params", {id:v.id}), v.validate("body", {newDuration:v.integer(1,9)}), rc.updateReservation);
router.delete("/api/reservations/:id", requireAuth, v.validate("params", {id:v.id}), privilegedReauth, rc.cancelReservation);
router.patch("/api/reservations/:id/seat", requireManager, v.validate("params", {id:v.id}), v.validate("body", {newSeatNumber:v.integer(1,12)}), reauthenticate(), rc.adminEditReservation);
router.post("/api/maintenance/toggle", requireAdmin, v.validate("body", {labNumber:v.integer(1,3),seatNumber:v.integer(1,12)}), reauthenticate(), rc.toggleMaintenance);
 
module.exports = router;
