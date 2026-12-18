const express = require("express");
const authControllers = require("../controllers/auth.controller");
const {
  validationRegistration,
} = require("../middlewares/validationMiddleware");
const upload = require("../middlewares/uploadMiddleware");

const router = express.Router();

router.post(
  "/register",
  upload.single("profileImage"),
  validationRegistration,
  authControllers.registerStudent,
);

router.post("/login", authControllers.loginStudent);

module.exports = router;
