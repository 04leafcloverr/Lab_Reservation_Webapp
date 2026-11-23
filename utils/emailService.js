const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

exports.sendConfirmationEmail = async (user, reservation, labContext) => {
    if (!user || !user.email) return;

    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: 'Reservation Confirmation',
            text: `Hello ${user.fullName || 'Student'},

Your reservation has been confirmed.

Details:
Date & Time: ${reservation.date} ${reservation.startTime}
Location: ${labContext.building}, Floor ${labContext.floor}, Room ${labContext.room}
Seat: ${reservation.seatNumber}

Thank you!`
        };

        await transporter.sendMail(mailOptions);
    } catch (err) {
        console.error('Error sending confirmation email:', err);
    }
};

exports.sendExpirationWarningEmail = async (user, reservation, labContext) => {
    if (!user || !user.email) return;

    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: 'Reservation Expiring Soon',
            text: `Hello ${user.fullName || 'Student'},

Your reservation for Seat ${reservation.seatNumber} at ${labContext.room} is expiring in 10 minutes.

Please save your work and prepare to vacate the seat, or extend your reservation if needed.`
        };

        await transporter.sendMail(mailOptions);
    } catch (err) {
        console.error('Error sending expiration warning email:', err);
    }
};