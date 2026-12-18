const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));

// ---- Temporary server-side storage (resets on restart) ----
const submissions = [];
let nextId = 1;

// ---- Allowed values (used by both the form and the validator) ----
const COUNTRIES = ["India", "United States", "United Kingdom", "Canada", "Australia", "Other"];
const SKILLS = ["HTML", "CSS", "JavaScript", "Node.js", "Python", "SQL"];
const GENDERS = ["Male", "Female", "Other"];

// ---- Server-side validation ----
// Never trust the browser: this runs even if client-side JS is disabled or bypassed.
function validate(body) {
  const errors = {};
  const data = {};

  data.name = (body.name || "").trim();
  if (data.name.length < 2 || data.name.length > 50) errors.name = "Name must be 2-50 characters.";
  else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(data.name)) errors.name = "Name can contain only letters, spaces, . ' and -";

  data.email = (body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.email = "Enter a valid email address.";
  else if (submissions.some((s) => s.email === data.email)) errors.email = "This email is already registered.";

  data.phone = (body.phone || "").replace(/[\s-]/g, "");
  if (!/^[6-9]\d{9}$/.test(data.phone)) errors.phone = "Enter a valid 10-digit mobile number starting with 6-9.";

  data.dob = (body.dob || "").trim();
  const dobDate = new Date(data.dob);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.dob) || Number.isNaN(dobDate.getTime())) {
    errors.dob = "Select a valid date of birth.";
  } else {
    const age = ageFrom(dobDate);
    if (age < 13) errors.dob = "You must be at least 13 years old.";
    else if (age > 100) errors.dob = "Please enter a realistic date of birth.";
    else data.age = age;
  }

  data.gender = body.gender || "";
  if (!GENDERS.includes(data.gender)) errors.gender = "Please select a gender.";

  const rawSkills = body.skills === undefined ? [] : [].concat(body.skills);
  data.skills = rawSkills.filter((s) => SKILLS.includes(s));
  if (data.skills.length === 0) errors.skills = "Select at least one skill.";

  data.country = body.country || "";
  if (!COUNTRIES.includes(data.country)) errors.country = "Please select a country.";

  const password = body.password || "";
  if (password.length < 8) errors.password = "Password must be at least 8 characters.";
  else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password))
    errors.password = "Password needs an uppercase letter, a lowercase letter and a number.";

  if (!errors.password && body.confirm !== password) errors.confirm = "Passwords do not match.";
  else if (errors.password && !body.confirm) errors.confirm = "Please confirm your password.";

  data.rating = Number(body.rating);
  if (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5) errors.rating = "Rating must be between 1 and 5.";

  data.comments = (body.comments || "").trim();
  if (data.comments.length > 300) errors.comments = "Comments can be at most 300 characters.";

  if (body.terms !== "on") errors.terms = "You must accept the terms.";

  return { errors, data };
}

function ageFrom(dob) {
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
}

// ---- Routes ----
const formOptions = { COUNTRIES, SKILLS, GENDERS };

app.get("/", (req, res) => {
  res.render("index", { title: "Registration", errors: {}, values: { rating: 3, skills: [] }, ...formOptions });
});

app.post("/submit", (req, res) => {
  const { errors, data } = validate(req.body);

  if (Object.keys(errors).length > 0) {
    // Re-render the form with messages and the user's previous input (never the passwords)
    const values = { ...req.body, skills: [].concat(req.body.skills || []) };
    delete values.password;
    delete values.confirm;
    return res.status(400).render("index", { title: "Registration", errors, values, ...formOptions });
  }

  // Passwords are validated and then discarded: never store plain-text passwords.
  const entry = { id: nextId++, ...data, submittedAt: new Date().toLocaleString("en-IN") };
  submissions.push(entry);
  res.render("success", { title: "Registration Successful", entry });
});

app.get("/submissions", (req, res) => {
  res.render("submissions", { title: "Submissions", submissions });
});

app.post("/delete/:id", (req, res) => {
  const idx = submissions.findIndex((s) => s.id === Number(req.params.id));
  if (idx !== -1) submissions.splice(idx, 1);
  res.redirect("/submissions");
});

// JSON view of the temporary storage (handy for checking in the browser)
app.get("/api/submissions", (req, res) => res.json(submissions));

app.use((req, res) => res.status(404).render("404", { title: "Page Not Found" }));

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
