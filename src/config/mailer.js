const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

async function sendWelcomeEmail(student) {
    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: student.email,
        subject: "Welcome to Student Portal",
        html: `
            <h2>Welcome, ${student.name}!</h2>
            <p>Your student account has been created successfully.</p>
            <p><strong>Course:</strong> ${student.course}</p>
            <p>We are happy to have you with us.</p>
            <p>Regards,<br>Student Portal Team</p>
        `
    });
}

module.exports = sendWelcomeEmail;
