// routes/askMaster.route.js
const express = require("express");
const router = express.Router();
const userAuth = require("../controllers/userAuth");
const { askMaster } = require("../controllers/askMaster.controller");

router.post("/", userAuth, askMaster);

module.exports = router;
