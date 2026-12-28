const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");

const serviceAccount = require("./serviceAccountKey.json");


initializeApp({
  credential: cert(serviceAccount),
});


const auth = getAuth();
const db = getFirestore();


async function createAdmin() {

  const phone = (process.env.ADMIN_PHONE || "").trim();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD || "";

  if (!/^01[3-9][0-9]{8}$/.test(phone)) {
    throw new Error("Set ADMIN_PHONE to a valid 11-digit Bangladesh phone number (01XXXXXXXXX).");
  }
  if (password.length < 12) {
    throw new Error("Set ADMIN_BOOTSTRAP_PASSWORD to a strong password (at least 12 characters).");
  }

  // Same format as Flutter AuthIdentity
  const internalEmail = `p${phone}@auth.rokterbadhon.internal`;


  try {

    // 1. Create Firebase Auth User
    const authUser = await auth.createUser({
      email: internalEmail,
      password: password,
      emailVerified: true,
    });


    console.log("Firebase Auth Created");
    console.log("UID:", authUser.uid);


    // 2. Create Firestore user document
    const userRef = db.collection("users").doc();

    await userRef.set({

      name: "System Admin",

      phone: phone,

      email: null,

      blood_group: null,

      profession: "Admin",

      address: null,

      photo_url: null,


      access_role: "developer_admin",

      active: true,

      login_enabled: true,

      preferred_language: "bn",


      created_at: Timestamp.now(),

      created_by: "system",

      updated_at: Timestamp.now(),

      updated_by: "system"

    });


    console.log("User document created:", userRef.id);



    // 3. Create auth_links
    await db.collection("auth_links").doc(authUser.uid).set({

      user_id: userRef.id,

      active: true,

      created_at: Timestamp.now(),

      created_by: "system"

    });


    console.log("Auth link created");

    console.log("DONE ✅");


  } catch(error){

    console.error(error);

  }

}


createAdmin();