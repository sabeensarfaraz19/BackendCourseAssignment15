const studentModel = require("../models/studentModel");
const uploadToCloudinary = require("../config/uploadToCloudinary");
const sendWelcomeEmail = require("../config/mailer");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

async function registerStudent(req, res, next) {
  try {
    const { name, email, password, course } = req.body;

    const isAlreadyExisted = await studentModel.findOne({ email });

    if (isAlreadyExisted) {
      return res.status(409).json({
        success: false,
        message: "User Already Exist",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Profile image is required",
      });
    }

    const imageResult = await uploadToCloudinary(req.file.buffer);

    const student = await studentModel.create({
      name,
      email,
      password: hashedPassword,
      course,
      profileImage: imageResult.secure_url,
      role: "student",
    });

    // Send welcome email
    try {
      await sendWelcomeEmail(student);
      console.log("Welcome email sent successfully");
    } catch (emailError) {
      console.error("Welcome email failed:", emailError.message);
    }

    res.status(201).json({
      success: true,
      message: "User Successfully Created",
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        course: student.course,
        role: student.role,
      },
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
}

async function loginStudent(req, res) {
  try {
    const { email, password } = req.body;

    const student = await studentModel.findOne({ email });

    if (!student) {
      return res
        .status(401)
        .json({ success: false, message: "invalid email or password" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, student.password);

    if (!isPasswordCorrect) {
      return res
        .status(401)
        .json({ success: false, message: "invalid email or password" });
    }

    const token = jwt.sign(
      { id: student._id, role: student.role },
      process.env.JWT_SECRET,
      { expiresIn: "15m" },
    );

    res.status(200).json({
      success: true,
      message: "Login Successfully",
      token,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        course: student.course,
        profileImage: student.profileImage,
        role: student.role,
      },
    });
  } catch (err) {
    console.log("Something went wrong", err);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}
module.exports = { registerStudent, loginStudent };
