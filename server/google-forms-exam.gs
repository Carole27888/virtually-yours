/**
 * VA Training final exam (Google Forms quiz) -> website certificates.
 *
 * Paste this into a NEW Apps Script project (script.google.com > New project),
 * fill in WEBHOOK_SECRET below, then run setUpFinalExam once.
 *
 * It creates the quiz, and every time a student submits it, sends their
 * name, email and score to the website. The website stores the attempt,
 * emails the result, and lists passes on /admin for you to approve.
 * The answer key stays inside Google Forms: it is never sent anywhere.
 */

// The same value as EXAM_WEBHOOK_SECRET in Vercel. Keep it private.
const WEBHOOK_SECRET = "PASTE_THE_EXAM_WEBHOOK_SECRET_HERE";
const WEBHOOK_URL = "https://www.virtuallyhandledco.com/api/exam-attempt";

const NAME_TITLE = "Your full name, exactly as it should appear on your certificate";
const CONFIRM_TITLE = "Confirm your name";
const CONFIRM_TEXT =
  "I confirm my name above is spelled correctly. I understand it cannot be changed after my certificate is issued without approval.";

/** Run once. Creates the quiz and connects it to the website. */
function setUpFinalExam() {
  const form = FormApp.create("VA Training: Final Exam");
  form.setIsQuiz(true);
  form.setCollectEmail(true);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  form.setDescription(
    "Final exam for the Virtually Handled Co. VA Training.\n" +
      "Answer every question, then submit. Your result is emailed to you straight away. " +
      "If you do not pass, you can retake the exam."
  );

  form
    .addTextItem()
    .setTitle(NAME_TITLE)
    .setHelpText("Use your real first and last name, with the right spelling and capital letters.")
    .setRequired(true);
  form.addCheckboxItem().setTitle(CONFIRM_TITLE).setChoiceValues([CONFIRM_TEXT]).setRequired(true);

  // Two example questions. Edit or delete them in Google Forms and add your own:
  // give each question points and mark the correct answer in "Answer key".
  const q1 = form.addMultipleChoiceItem().setTitle("Example: Which tool is best for scheduling client meetings?").setPoints(1).setRequired(true);
  q1.setChoices([q1.createChoice("Calendly", true), q1.createChoice("Canva", false), q1.createChoice("Photoshop", false)]);
  const q2 = form.addMultipleChoiceItem().setTitle("Example: A client emails at 9pm. What should you do first?").setPoints(1).setRequired(true);
  q2.setChoices([
    q2.createChoice("Ignore it until next week", false),
    q2.createChoice("Acknowledge it within your agreed response time", true),
    q2.createChoice("Forward it to a friend", false),
  ]);

  form.setConfirmationMessage(
    "Thank you! Your exam has been submitted. Your result is on its way to your email. " +
      "If you passed, we will send your certificate once we have checked your details."
  );

  ScriptApp.newTrigger("onExamSubmit").forForm(form).onFormSubmit().create();

  Logger.log("EXAM LINK (send this to students): " + form.getPublishedUrl());
  Logger.log("EDIT LINK (add your questions here): " + form.getEditUrl());
}

/** Runs automatically on every submission. */
function onExamSubmit(e) {
  sendAttempt_(e.source, e.response);
}

/** Sends every past submission again. Safe: the website ignores ones it already has. */
function resendAllAttempts() {
  const form = FormApp.openById(findExamFormId_());
  form.getResponses().forEach((r) => sendAttempt_(form, r));
}

function sendAttempt_(form, response) {
  let score = 0;
  response.getGradableItemResponses().forEach((g) => (score += Number(g.getScore()) || 0));
  const maxScore = form.getItems().reduce((sum, item) => sum + pointsOf_(item), 0);

  let fullName = "";
  let nameConfirmed = false;
  response.getItemResponses().forEach((ir) => {
    const title = ir.getItem().getTitle();
    if (title === NAME_TITLE) fullName = String(ir.getResponse() || "");
    if (title === CONFIRM_TITLE) nameConfirmed = [].concat(ir.getResponse() || []).length > 0;
  });

  const payload = {
    responseId: response.getId(),
    email: response.getRespondentEmail(),
    fullName: fullName,
    nameConfirmed: nameConfirmed,
    score: score,
    maxScore: maxScore,
    submittedAt: response.getTimestamp().toISOString(),
    retakeUrl: form.getPublishedUrl(),
  };

  const res = UrlFetchApp.fetch(WEBHOOK_URL, {
    method: "post",
    contentType: "application/json",
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    // Throwing makes Google email you about the failed run, so nothing is lost silently.
    throw new Error("Website refused the attempt (" + res.getResponseCode() + "): " + res.getContentText());
  }
}

function pointsOf_(item) {
  const T = FormApp.ItemType;
  const cast = {};
  cast[T.MULTIPLE_CHOICE] = () => item.asMultipleChoiceItem();
  cast[T.CHECKBOX] = () => item.asCheckboxItem();
  cast[T.LIST] = () => item.asListItem();
  cast[T.TEXT] = () => item.asTextItem();
  cast[T.PARAGRAPH_TEXT] = () => item.asParagraphTextItem();
  cast[T.SCALE] = () => item.asScaleItem();
  try {
    return cast[item.getType()] ? Number(cast[item.getType()]().getPoints()) || 0 : 0;
  } catch (err) {
    return 0; // question types that cannot be marked
  }
}

function findExamFormId_() {
  const files = DriveApp.getFilesByName("VA Training: Final Exam");
  if (!files.hasNext()) throw new Error("Exam form not found in Google Drive");
  return files.next().getId();
}
