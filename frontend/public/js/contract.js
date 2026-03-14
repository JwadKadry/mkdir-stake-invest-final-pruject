let signaturePad = null;
let contractId = null;
let currentContract = null;

const el = (id) => document.getElementById(id);

function fmtILS(value) {
  return `₪ ${Number(value || 0).toLocaleString("he-IL")}`;
}

function getCurrentContractSnapshot() {
  const contractTextEl = el("contractText");

  return {
    contractVersion: "stake-il-v1",
    contractSnapshotHtml: contractTextEl?.innerHTML || "",
    contractSnapshotText: contractTextEl?.innerText || "",
  };
}

function showError(message) {
  const errorEl = el("error");
  if (!errorEl) return;
  errorEl.textContent = message || "";
  errorEl.style.display = message ? "block" : "none";
}

function hideError() {
  showError("");
}

function setMessage(message, isError = true) {
  const box = el("contractMessage");
  if (!box) return;
  box.textContent = message || "";
  box.style.color = isError ? "#b91c1c" : "#166534";
}

function showSignedBanner(message) {
  const banner = el("signedBanner");
  if (!banner) return;
  banner.textContent = message || "החוזה נחתם בהצלחה.";
  banner.style.display = "block";
}

function hideSignatureSectionAfterSuccess() {
  const signBox = el("signBox");
  if (signBox) signBox.style.display = "none";
}

function buildFullContractHtml({ contract, property }) {
  const signerName = contract?.signerName || "";
  const propertyTitle = property?.title || contract?.propertyTitle || "";
  const propertyCity = property?.city || contract?.propertyCity || "";
  const propertyValue = fmtILS(contract?.propertyValue || 0);
  const amount = fmtILS(contract?.amount || 0);
  const ownershipPercent = `${(Number(contract?.ownershipPercent || 0) * 100).toFixed(2)}%`;
  const signedAt = contract?.signedDate
    ? new Date(contract.signedDate).toLocaleString("he-IL")
    : "____________";
  const contractId = contract?.id || contract?._id || "____________";

  return `
    <h2>הסכם השקעה ורכישת זכות כלכלית/חלק יחסי בנכס</h2>
    <p><strong>באמצעות פלטפורמת STAKE-IL</strong></p>

    <p>הסכם זה נערך ונחתם ביום <strong>${signedAt}</strong> בין:</p>

    <div class="contract-section">
      <h3>1. מפעילת הפלטפורמה</h3>
      <p>שם החברה: STAKE-IL REAL ESTATE TECHNOLOGY LTD.</p>
      <p>מס' חברה: ____________</p>
      <p>כתובת: ____________</p>
      <p>דוא"ל: ____________</p>
      <p>טלפון: ____________</p>
      <p>להלן: "החברה" או "מפעילת הפלטפורמה"</p>
    </div>

    <div class="contract-section">
      <h3>2. המשקיע</h3>
      <p>שם מלא: <strong>${signerName || "____________"}</strong></p>
      <p>מס' תעודת זהות / דרכון: ____________</p>
      <p>כתובת: ____________</p>
      <p>דוא"ל: ____________</p>
      <p>טלפון: ____________</p>
      <p>להלן: "המשקיע"</p>
    </div>

    <p>החברה והמשקיע ייקראו יחד להלן: "הצדדים".</p>

    <div class="contract-section">
      <h3>1. מבוא והצהרות כלליות</h3>
      <p>1.1 החברה מפעילה פלטפורמה דיגיטלית המאפשרת למשתמשים רשומים לעיין בהזדמנויות השקעה בנכסי נדל"ן, לבחון נתוני נכסים, לבצע השקעה דיגיטלית, לחתום על מסמכים באופן אלקטרוני ולעקוב אחר השקעותיהם באזור האישי.</p>
      <p>1.2 כל הזדמנות השקעה המוצגת בפלטפורמה עשויה להיות מובנית באמצעות נכס מוחזק ישירות, זכות חוזית, נאמנות, או באמצעות ישות ייעודית נפרדת (SPV) שתשמש להחזקת הזכויות בנכס המסוים, בהתאם למבנה העסקה כפי שיוצג בעמוד ההשקעה של אותו נכס.</p>
      <p>1.3 המשקיע מעוניין להשקיע סכום כספי בפרויקט/נכס המפורט בנספח א' להסכם זה, ולקבל בתמורה זכות כלכלית ו/או זכות חוזית ו/או זכות השתתפות בישות הייעודית, הכל בהתאם למבנה העסקה המפורט בפלטפורמה ובמסמכי העסקה.</p>
      <p>1.4 המשקיע מאשר כי קרא את כל פרטי ההשקעה, הבין כי אין מדובר בפיקדון בנקאי, וכי כל השקעה בנדל"ן או בזכות הקשורה בנדל"ן כרוכה בסיכונים, לרבות אפשרות להפסד מלא או חלקי של הכספים המושקעים.</p>
      <p>1.5 המבוא והנספחים להסכם זה מהווים חלק בלתי נפרד ממנו.</p>
    </div>

    <div class="contract-section">
      <h3>2. הגדרות</h3>
      <p>"הפלטפורמה" – אתר האינטרנט ו/או האפליקציה של STAKE-IL וכל ממשק דיגיטלי אחר שבאמצעותו מוצעת ההשקעה.</p>
      <p>"הנכס" – נכס המקרקעין או הזכות במקרקעין המפורטים בנספח א'.</p>
      <p>"הישות הייעודית" / "SPV" – חברה ייעודית או ישות משפטית אחרת, אם תוקם, לצורך החזקה, ניהול או תפעול של ההשקעה בנכס מסוים בלבד.</p>
      <p>"סכום ההשקעה" – הסכום שהמשקיע התחייב להשקיע וששולם בפועל.</p>
      <p>"החלק היחסי" – החלק הכלכלי, החוזי או ההשתתפותי של המשקיע בנכס או ב-SPV, לפי מסמכי העסקה.</p>
      <p>"מועד הסגירה" – המועד שבו הושלמו גיוס הכספים, החתימות, האימותים והתנאים המוקדמים לביצוע העסקה.</p>
      <p>"הכנסות" – דמי שכירות, תקבולים, מימוש, השבחה או כל הכנסה אחרת מהנכס, לאחר ניכוי הוצאות, מיסים, עמלות ודמי ניהול ככל שיחולו.</p>
      <p>"אזור אישי" – חשבון המשתמש של המשקיע בפלטפורמה.</p>
    </div>

    <div class="contract-section">
      <h3>3. מהות העסקה</h3>
      <p>3.1 המשקיע משקיע בחלק יחסי מהעסקה המתוארת בנספח א', בהתאם לסכום ההשקעה שאושר על ידו בממשק ההשקעה.</p>
      <p>3.2 החברה רשאית לבנות כל עסקה במבנה משפטי סביר ומקובל, ובכלל זה: החזקה ישירה בזכות, החזקה באמצעות SPV, זכות חוזית לקבלת חלק יחסי מהכנסות וממימוש, או כל מבנה אחר שיפורט באופן ברור במסמכי העסקה.</p>
      <p>3.3 אלא אם צוין במפורש אחרת, אין בהשקעת המשקיע כדי להקנות לו חזקה פיזית בנכס, זכות שימוש אישי בנכס, זכות לנהל את הנכס בפועל או זכות להירשם כבעלים ישיר בטאבו.</p>
      <p>3.4 זכויות המשקיע הן הזכויות המפורטות במפורש בהסכם זה, בנספחים, ובעמוד העסקה בפלטפורמה בלבד.</p>
    </div>

    <div class="contract-section">
      <h3>4. פרטי ההשקעה</h3>
      <p>4.1 פרטי ההשקעה הספציפיים יהיו כמפורט בנספח א'.</p>
      <p>4.2 כל נתון בדבר תשואה צפויה, שווי עתידי, שיעור תפוסה, שכר דירה חזוי או רווח צפוי הוא אומדן בלבד, אינו התחייבות ואינו מבטיח תוצאה כלשהי.</p>
    </div>

    <div class="contract-section">
      <h3>5. פתיחת חשבון, אימות וזיהוי</h3>
      <p>5.1 המשקיע מתחייב להשלים הליך הרשמה מלא, למסור פרטים נכונים, מלאים ומדויקים, ולעדכנם במקרה של שינוי.</p>
      <p>5.2 החברה רשאית לבצע הליכי זיהוי, אימות זהות, בדיקות מניעת הונאה, בדיקות מקור כספים, KYC, AML וכל בדיקה רגולטורית או תפעולית אחרת לפי שיקול דעתה.</p>
      <p>5.3 החברה תהיה רשאית לעכב, להשהות או לבטל השקעה אם נמסרו פרטים שגויים, לא הושלם הליך אימות, קיים חשש להפרת דין או חשש סביר להונאה, הלבנת הון או שימוש אסור בפלטפורמה.</p>
    </div>

    <div class="contract-section">
      <h3>6. תשלום סכום ההשקעה</h3>
      <p>6.1 המשקיע ישלם את סכום ההשקעה באמצעי התשלום המאושרים בפלטפורמה.</p>
      <p>6.2 רק לאחר קליטת הכספים, אישור ההשקעה, השלמת הבדיקות הנדרשות והתקיימות התנאים המוקדמים – תיחשב ההשקעה כמאושרת.</p>
      <p>6.3 עד להשלמת העסקה, הכספים עשויים להיות מוחזקים בחשבון נאמנות, בחשבון ייעודי, אצל ספק סליקה או בכל מנגנון תפעולי אחר שהחברה תבחר.</p>
      <p>6.4 אם העסקה לא תושלם מכל סיבה שהיא, החברה תהיה רשאית להשיב למשקיע את סכום ההשקעה, בניכוי עמלות סליקה/החזר/עלויות צד ג' אם צוין כך מראש בדף העסקה.</p>
    </div>

    <div class="contract-section">
      <h3>7. זכויות המשקיע</h3>
      <p>7.1 בכפוף לתנאי הסכם זה ומסמכי העסקה, המשקיע יהיה זכאי לחלקו היחסי בהכנסות נטו שיופקו מן הנכס.</p>
      <p>7.2 בכפוף למימוש, מכירה או אירוע נזילות אחר, המשקיע יהיה זכאי לחלקו היחסי בתמורת המימוש נטו, לאחר ניכוי חובות, הוצאות, עמלות, מסים ותשלומים לצדדים שלישיים.</p>
      <p>7.3 המשקיע יהיה זכאי לצפות באזור האישי במידע בסיסי על ההשקעה, לרבות סטטוס השקעה, מסמכים רלוונטיים ודיווחים כפי שהחברה תבחר להעמיד.</p>
      <p>7.4 אלא אם צוין אחרת במפורש, למשקיע אין זכות הצבעה ניהולית שוטפת, זכות לבחור שוכר, לקבוע מחיר מכירה, לדרוש פירוק השקעה או לחייב את החברה לבצע פעולה מסוימת בנכס.</p>
    </div>

    <div class="contract-section">
      <h3>8. ניהול הנכס והעסקה</h3>
      <p>8.1 החברה ו/או מי מטעמה ו/או מנהל הנכס ו/או ה-SPV יהיו אחראים לניהול, תפעול, השכרה, תחזוקה, שיווק, מכירה, גבייה, התקשרות עם ספקים, ביטוחים וטיפול משפטי הקשור לנכס.</p>
      <p>8.2 החברה תהיה רשאית להתקשר עם צדדים שלישיים לצורך ניהול ותפעול הנכס.</p>
      <p>8.3 החברה תפעל בתום לב ובאופן מסחרי סביר, אך אינה מתחייבת כי הנכס יהיה מושכר בכל עת, כי יניב הכנסה מסוימת, או כי יימכר ברווח.</p>
    </div>

    <div class="contract-section">
      <h3>9. חלוקת הכנסות</h3>
      <p>9.1 ככל שתופקנה הכנסות מהנכס, הן תחושבנה לאחר ניכוי, בין היתר, דמי ניהול, הוצאות תחזוקה, תיקונים ושיפוצים, ביטוח, מסים, שכר טרחה והוצאות סבירות אחרות הקשורות לנכס או לעסקה.</p>
      <p>9.2 חלוקת הכנסות, אם תתבצע, תיעשה במועדים שייקבעו על ידי החברה לפי מדיניות העסקה.</p>
      <p>9.3 החברה תהיה רשאית לעכב חלוקה לצורך שמירת רזרבה תפעולית, תיקונים, הוצאות צפויות, דרישות דין או אינטרס סביר של העסקה.</p>
    </div>

    <div class="contract-section">
      <h3>10. תקופת ההשקעה ונזילות</h3>
      <p>10.1 ההשקעה מיועדת להיות השקעה לטווח בינוני/ארוך, בהתאם לתקופה המשוערת המפורטת בנספח א'.</p>
      <p>10.2 המשקיע מבין ומאשר כי מדובר בהשקעה שאינה בהכרח נזילה.</p>
      <p>10.3 אם תעמיד החברה מנגנון יציאה, שוק משני או בקשת מכירה – אין בכך התחייבות לנזילות, למחיר כלשהו או למציאת רוכש.</p>
      <p>10.4 החברה לא תהיה אחראית לכל הפסד הנובע מאי-יכולת של המשקיע למכור את חלקו במועד או במחיר הרצוי לו.</p>
    </div>

    <div class="contract-section">
      <h3>11. עמלות, דמי ניהול והוצאות</h3>
      <p>11.1 המשקיע מאשר כי החברה עשויה לגבות עמלות ו/או דמי ניהול ו/או דמי הצלחה ו/או הוצאות עסקה, כפי שיפורטו בעמוד העסקה, בנספח א' או במחירון הפלטפורמה.</p>
      <p>11.2 ייתכנו חיובים בגין עמלת פלטפורמה, עמלת הקמה/סגירת עסקה, דמי ניהול שוטפים, דמי ניהול נכס, הוצאות משפטיות/חשבונאיות, עמלות בנקאיות/סליקה והוצאות מכירה/מימוש.</p>
      <p>11.3 כל סכום כאמור יכול להיות מנוכה מהכנסות הנכס או מתמורת המימוש, אלא אם צוין אחרת.</p>
    </div>

    <div class="contract-section">
      <h3>12. סיכונים והיעדר התחייבות לתשואה</h3>
      <p>12.1 המשקיע מאשר כי ידוע לו שהשקעה באמצעות הפלטפורמה כרוכה בסיכונים רבים, לרבות ירידת ערך, קושי בהשכרה, הוצאות בלתי צפויות, שינויי רגולציה, סיכוני מימון ואובדן חלקי או מלא של ההשקעה.</p>
      <p>12.2 החברה אינה מתחייבת לתשואה מינימלית כלשהי, לרווח, לנזילות, לשמירת ערך הקרן או למועד יציאה מסוים.</p>
      <p>12.3 המשקיע מצהיר כי ביצע הערכה עצמאית, או שהייתה לו אפשרות לבצע הערכה עצמאית, ביחס לכדאיות ההשקעה.</p>
    </div>

    <div class="contract-section">
      <h3>13. מצגים והתחייבויות של המשקיע</h3>
      <p>המשקיע מצהיר ומתחייב כי הוא כשיר משפטית להתקשר בהסכם זה, כי הכספים המושקעים שייכים לו כדין או שהוא מורשה להשקיעם כדין, וכי קרא את מסמכי העסקה והבין את הסיכונים.</p>
    </div>

    <div class="contract-section">
      <h3>14. מצגים והתחייבויות של החברה</h3>
      <p>14.1 החברה מצהירה כי היא מפעילה את הפלטפורמה לצורכי הצגת הזדמנויות השקעה, ניהול תהליך דיגיטלי ותפעול מערך ההשקעות בהתאם למבנה העסקה שנבחר.</p>
      <p>14.2 החברה מתחייבת לפעול בתום לב, באמצעים סבירים, ולשמור תיעוד דיגיטלי של מסמכי ההשקעה והחתימה.</p>
      <p>14.3 החברה אינה נותנת ייעוץ השקעות אישי, ייעוץ מס, ייעוץ משפטי או ייעוץ שמאי, אלא אם צוין אחרת במפורש ובכתב.</p>
    </div>

    <div class="contract-section">
      <h3>15. חתימה דיגיטלית ומסמכים אלקטרוניים</h3>
      <p>15.1 המשקיע מאשר כי אישור ההשקעה, סימון תיבות הסכמה, הזנת קוד אימות, חתימה דיגיטלית, חתימה אלקטרונית או חתימה על מסך – ייחשבו כהסכמה מחייבת לכל דבר ועניין.</p>
      <p>15.2 מסמכים חתומים דיגיטלית, אישורי מערכת, לוגים, כתובות IP, חותמות זמן, תיעוד SMS/Email וקבצי PDF חתומים ישמשו ראיה קבילה לקיומה של ההסכמה ולביצוע ההתקשרות.</p>
      <p>15.3 המשקיע מסכים לקבל מסמכים, הודעות, דוחות ועדכונים באמצעים אלקטרוניים.</p>
    </div>

    <div class="contract-section">
      <h3>16. ביטול, דחייה או אי-השלמת עסקה</h3>
      <p>16.1 החברה רשאית לדחות, לבטל או לא להשלים עסקה אם לא גויס הסכום הנדרש, לא התקיימו תנאים מוקדמים, התגלתה מניעה משפטית/מסחרית, העסקה הפכה בלתי כדאית או התקבלה אינדיקציה להפרת דין או לסיכון מהותי.</p>
      <p>16.2 במקרה כזה, ובכפוף לדין ולמסמכי העסקה, יוחזרו למשקיע כספיו כפי שנקבע בתנאי העסקה.</p>
    </div>

    <div class="contract-section">
      <h3>17. הגבלת אחריות</h3>
      <p>17.1 החברה לא תישא באחריות לכל נזק עקיף, תוצאתי, אובדן רווח, אובדן הזדמנות, ירידת ערך או נזק שנגרם כתוצאה מהשקעה בנכס.</p>
      <p>17.2 אחריות החברה, ככל שקיימת ועל פי דין, תוגבל לסכום דמי הפלטפורמה שנגבו בפועל מן המשקיע ביחס לאותה עסקה, למעט במקרה של מרמה או מעשה זדון.</p>
    </div>

    <div class="contract-section">
      <h3>18. סודיות, פרטיות ושימוש במידע</h3>
      <p>18.1 החברה תהיה רשאית לאסוף, לשמור, לעבד ולהשתמש במידע אישי של המשקיע לצורך תפעול הפלטפורמה, אימות, ניהול השקעות, עמידה בדרישות דין, מניעת הונאה ושיפור השירות.</p>
      <p>18.2 המשקיע מסכים להעברת מידע לצדדים שלישיים הנדרשים לצורך העסקה.</p>
      <p>18.3 כל שימוש במידע ייעשה בהתאם למדיניות הפרטיות של הפלטפורמה.</p>
    </div>

    <div class="contract-section">
      <h3>19. מיסוי</h3>
      <p>19.1 כל מס, היטל, אגרה או תשלום חובה החל על המשקיע בקשר עם ההשקעה, ההכנסות או המימוש – יחולו על המשקיע בלבד.</p>
      <p>19.2 החברה תהיה רשאית לנכות מס במקור אם תידרש לכך על פי דין.</p>
      <p>19.3 המשקיע מצהיר כי הובהר לו שעליו לקבל ייעוץ מס עצמאי.</p>
    </div>

    <div class="contract-section">
      <h3>20. המחאה והעברת זכויות</h3>
      <p>20.1 המשקיע לא יהיה רשאי להמחות, לשעבד, להעביר או למכור את זכויותיו לפי הסכם זה, אלא אם הדבר מותר במפורש במסמכי העסקה ובאישור החברה.</p>
      <p>20.2 החברה תהיה רשאית להמחות או להעביר את זכויותיה ו/או התחייבויותיה לגורם קשור או לצד שלישי אחר, ובלבד שלא ייפגעו מהותית זכויות המשקיע.</p>
    </div>

    <div class="contract-section">
      <h3>21. הודעות</h3>
      <p>21.1 כל הודעה לפי הסכם זה יכולה להישלח באמצעות דוא"ל, הודעה באזור האישי, SMS, WhatsApp עסקי, או בכל אמצעי דיגיטלי אחר שאושר בפלטפורמה.</p>
      <p>21.2 הודעה תיחשב כאילו נמסרה בדוא"ל בתוך 24 שעות ממועד שליחתה, באזור האישי במועד העלאתה, וב-SMS במועד שליחתו אלא אם התקבלה הודעת כשל.</p>
    </div>

    <div class="contract-section">
      <h3>22. הדין החל וסמכות שיפוט</h3>
      <p>22.1 על הסכם זה יחולו דיני מדינת ישראל בלבד.</p>
      <p>22.2 סמכות השיפוט הייחודית בכל מחלוקת הנובעת מהסכם זה תהיה לבתי המשפט המוסמכים ב-______________.</p>
    </div>

    <div class="contract-section">
      <h3>23. שונות</h3>
      <p>23.1 הסכם זה, יחד עם נספח א', מדיניות הפלטפורמה, מדיניות הפרטיות, גילוי הסיכונים ומסמכי העסקה הדיגיטליים – מהווים את מלוא ההסכמה בין הצדדים.</p>
      <p>23.2 כל תיקון או שינוי להסכם זה ייעשה בכתב או באמצעי דיגיטלי מתועד בפלטפורמה.</p>
      <p>23.3 אם ייקבע כי הוראה מהוראות הסכם זה בטלה או בלתי אכיפה, לא יהיה בכך כדי לפגוע ביתר הוראות ההסכם.</p>
      <p>23.4 אי-מימוש זכות מצד החברה לא ייחשב כוויתור עליה.</p>
    </div>

    <div class="contract-appendix">
      <h3>נספח א' – פרטי העסקה</h3>
      <p>שם הנכס: <strong>${propertyTitle}</strong></p>
      <p>מספר נכס במערכת: <strong>${property?.id || property?._id || "____________"}</strong></p>
      <p>כתובת: <strong>${propertyCity}</strong></p>
      <p>שווי עסקה: <strong>${propertyValue}</strong></p>
      <p>סכום השקעת המשקיע: <strong>${amount}</strong></p>
      <p>החלק היחסי של המשקיע: <strong>${ownershipPercent}</strong></p>
      <p>מזהה עסקה: <strong>${contractId}</strong></p>
      <p>תאריך ושעה: <strong>${signedAt}</strong></p>
      <p>כתובת IP / מזהה מערכת: <strong>${contract?.signerIp || "____________"}</strong></p>
    </div>
  `;
}

function setContractText({ contract, property }) {
  const contractText = el("contractText");
  if (!contractText) return;
  contractText.innerHTML = buildFullContractHtml({ contract, property });
}

function refreshContractPreview() {
  if (!currentContract) return;

  const contractTextEl = el("contractText");
  const liveName = el("signerName")?.value?.trim();

  const previewContract = {
    ...currentContract,
    signerName: liveName || currentContract.signerName || "",
  };

  if (contractTextEl && currentContract.status !== "SIGNED") {
    contractTextEl.innerHTML = buildFullContractHtml({
      contract: previewContract,
      property: {
        id: currentContract.propertyId,
        _id: currentContract.propertyId,
        title: currentContract.propertyTitle,
        city: currentContract.propertyCity,
      },
    });
  }
}

function resizeSignatureCanvas() {
  const canvas = el("signatureCanvas");
  if (!canvas) return;

  const ratio = Math.max(window.devicePixelRatio || 1, 1);
  const width = canvas.offsetWidth;
  const height = 220;

  canvas.width = width * ratio;
  canvas.height = height * ratio;

  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);

  if (signaturePad) {
    signaturePad.clear();
  }
}

function initSignaturePad() {
  const canvas = el("signatureCanvas");
  if (!canvas || typeof SignaturePad === "undefined") return;

  resizeSignatureCanvas();

  signaturePad = new SignaturePad(canvas, {
    minWidth: 1,
    maxWidth: 2.5,
    penColor: "#111827",
  });

  window.addEventListener("resize", resizeSignatureCanvas);

  el("clearSignatureBtn")?.addEventListener("click", () => {
    signaturePad?.clear();
  });
}

async function loadContract() {
  if (!contractId) {
    showError("שגיאה: מזהה חוזה חסר");
    return;
  }

  try {
    const res = await fetch(`/api/contracts/${encodeURIComponent(contractId)}`, {
      credentials: "include",
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(json?.message || "שגיאה בטעינת החוזה");
    }

    const data = json.data || {};
    currentContract = data;

    const amount = Number(data.amount || 0);
    const propertyValue = Number(data.propertyValue || 0);
    const ownershipPercent = Number(data.ownershipPercent || 0);

    el("propertyTitle").textContent = data.propertyTitle || "—";
    el("propertyCity").textContent = data.propertyCity || "—";
    el("amount").textContent = fmtILS(amount);
    el("propertyValue").textContent = fmtILS(propertyValue);
    el("ownershipPercent").textContent = `${(ownershipPercent * 100).toFixed(2)}%`;

    const contractTextEl = el("contractText");

    if (contractTextEl) {
      if (data.contractSnapshotHtml && data.status === "SIGNED") {
        contractTextEl.innerHTML = data.contractSnapshotHtml;
      } else {
        contractTextEl.innerHTML = buildFullContractHtml({
          contract: data,
          property: {
            id: data.propertyId,
            _id: data.propertyId,
            title: data.propertyTitle,
            city: data.propertyCity,
          },
        });
      }
    }

    if (data.status === "SIGNED") {
      hideSignatureSectionAfterSuccess();

      const signStatus = el("signStatus");
      if (signStatus) {
        signStatus.textContent = "החוזה כבר נחתם";
        signStatus.style.display = "block";
      }

      const signedText = data.signedDate
        ? `החוזה כבר נחתם בתאריך ${new Date(data.signedDate).toLocaleString("he-IL")}`
        : "החוזה כבר נחתם בהצלחה.";

      showSignedBanner(signedText);
      setMessage("החוזה כבר נחתם.", false);
    }

    hideError();
  } catch (err) {
    console.error("Contract load error:", err);
    showError(err.message || "שגיאה בטעינת החוזה");
  }
}

function updateSignButtonState() {
  const name = el("signerName")?.value?.trim();
  const agreed = el("agreeCheck")?.checked;
  const button = el("signBtn");

  if (!button) return;
  button.disabled = !(name && agreed);
}

async function signContract() {
  const name = el("signerName")?.value?.trim();
  const agreed = el("agreeCheck")?.checked;

  if (!name) {
    showError("יש להזין שם מלא");
    return;
  }

  if (!agreed) {
    showError("יש לאשר את תנאי ההשקעה");
    return;
  }

  if (!contractId) {
    showError("שגיאה: מזהה חוזה חסר");
    return;
  }

  const signBtn = el("signBtn");
  const signStatus = el("signStatus");

  try {
    hideError();
    setMessage("");

    if (signBtn) signBtn.disabled = true;

    const payload = {
      name,
      agreed: true,
    };

    const snapshot = getCurrentContractSnapshot();
    payload.contractVersion = snapshot.contractVersion;
    payload.contractSnapshotHtml = snapshot.contractSnapshotHtml;
    payload.contractSnapshotText = snapshot.contractSnapshotText;

    if (signaturePad && !signaturePad.isEmpty()) {
      payload.signatureDataUrl = signaturePad.toDataURL("image/png");
    }

    const res = await fetch(`/api/contracts/${encodeURIComponent(contractId)}/sign`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data?.message || "שגיאה בחתימה");
    }

    currentContract = {
      ...(currentContract || {}),
      status: "SIGNED",
      signerName: name,
      signedDate: new Date().toISOString(),
      signatureDataUrl: payload.signatureDataUrl || null,
      contractVersion: payload.contractVersion,
      contractSnapshotHtml: payload.contractSnapshotHtml,
      contractSnapshotText: payload.contractSnapshotText,
    };

    const contractTextEl = el("contractText");
    if (contractTextEl) {
      contractTextEl.innerHTML =
        currentContract.contractSnapshotHtml ||
        buildFullContractHtml({
          contract: currentContract,
          property: {
            _id: currentContract?.propertyId,
            id: currentContract?.propertyId,
            title: currentContract?.propertyTitle,
            city: currentContract?.propertyCity,
          },
        });
    }

    hideSignatureSectionAfterSuccess();

    if (signStatus) {
      signStatus.textContent = "החתימה נשמרה בהצלחה";
      signStatus.style.display = "block";
    }

    showSignedBanner(`ההסכם אושר בהצלחה בתאריך ${new Date().toLocaleString("he-IL")}`);
    setMessage("ההסכם אושר בהצלחה.", false);

    const targetPropertyId = data?.propertyId || currentContract?.propertyId;

    if (data?.pdfReady) {
      window.open(`/api/contracts/${encodeURIComponent(contractId)}/download`, "_blank");

      if (targetPropertyId) {
        setTimeout(() => {
          window.location.href = `/property.html?id=${encodeURIComponent(targetPropertyId)}`;
        }, 1200);
      }
    } else {
      showError("ההסכם אושר, אבל יצירת ה-PDF נכשלה זמנית. נסה שוב להוריד בעוד רגע.");
      setMessage("ההסכם אושר בהצלחה. אפשר לנסות להוריד שוב מהכפתור הירוק.", false);
      if (signBtn) signBtn.disabled = false;
    }
  } catch (err) {
    console.error("Sign error:", err);
    showError(err.message || "שגיאה בחתימה");
    if (signBtn) signBtn.disabled = false;
  }
}

async function downloadContract() {
  if (!contractId) {
    showError("שגיאה: מזהה חוזה חסר");
    return;
  }

  window.open(`/api/contracts/${encodeURIComponent(contractId)}/download`, "_blank");
}

function goBackToProperty() {
  const propertyId = currentContract?.propertyId;
  if (!propertyId) {
    window.location.href = "/index.html";
    return;
  }

  window.location.href = `/property.html?id=${encodeURIComponent(propertyId)}`;
}

document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  contractId = params.get("contractId");

  initSignaturePad();

  await loadContract();

  el("signerName")?.addEventListener("input", () => {
    updateSignButtonState();
    refreshContractPreview();
  });
  el("agreeCheck")?.addEventListener("change", updateSignButtonState);
  el("signBtn")?.addEventListener("click", signContract);
  el("downloadBtn")?.addEventListener("click", downloadContract);
  el("backToPropertyBtn")?.addEventListener("click", goBackToProperty);
});

