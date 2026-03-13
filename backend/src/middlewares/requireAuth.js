const User = require("../models/User");

module.exports = async (req, res, next) => {
  try {
    if (process.env.DEBUG_AUTH === "1") {
      console.log("AUTH HEADERS cookie:", req.headers.cookie);
      console.log("AUTH PARSED cookies:", req.cookies);
      console.log("AUTH session:", req.session);
      console.log("AUTH session.userId:", req.session?.userId);
    }

    if (!req.session || !req.session.userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const user = await User.findById(req.session.userId);
    if (!user) {
      req.session.destroy(() => {});
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    req.userId = req.session.userId;
    req.user = {
      _id: user._id,
      id: user._id,
      email: user.email,
      name: user.name,
      isAdmin: !!user.isAdmin,
      role: user.role || "user",
    };

    next();
  } catch (e) {
    console.error("Auth middleware error:", e);
    res.status(500).json({ status: "ERROR", message: "server error" });
  }
};

