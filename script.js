import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================================
// 0. HIỆU ỨNG LƯỚT ĐẾN ĐÂU HIỆN ĐẾN ĐÓ (SCROLL REVEAL)
// ==========================================
const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("active");
        observer.unobserve(entry.target); // Hiện xong giữ nguyên trạng thái
      }
    });
  },
  {
    threshold: 0.12, // Chạm 12% khung hình là bắt đầu chạy hiệu ứng
    rootMargin: "0px 0px -30px 0px",
  }
);

function startScrollAnimations() {
  document
    .querySelectorAll(".reveal, .reveal-left, .reveal-right, .reveal-zoom")
    .forEach((el) => revealObserver.observe(el));
}

// 1. CÁ NHÂN HÓA TÊN KHÁCH MỜI QUA URL (?to=...)
const urlParams = new URLSearchParams(window.location.search);
const invitedGuest = urlParams.get("to");
if (invitedGuest && invitedGuest.trim() !== "") {
  const cleanName = invitedGuest.replace(/[-_]/g, " ").trim();
  document.getElementById("envGuestName").textContent = cleanName;
  document.getElementById("guestDisplay").textContent = cleanName;
  document.getElementById("guestName").value = cleanName;
  document.title = `Thiệp Cưới Kính Mời ${cleanName} - Thế Thắng & Thanh Nhàn`;
}

// 2. MỞ THIỆP PHONG BÌ + TỰ ĐỘNG PHÁT NHẠC + KÍCH HOẠT HIỆU ỨNG CUỘN
const bgMusic = document.getElementById("bgMusic");
const musicToggle = document.getElementById("musicToggle");
const envelopeOverlay = document.getElementById("envelopeOverlay");
let isPlaying = false;

function playMusic() {
  bgMusic
    .play()
    .then(() => {
      isPlaying = true;
      musicToggle.classList.add("playing");
    })
    .catch(() => {});
}

document.getElementById("openCardBtn").addEventListener("click", () => {
  playMusic();
  envelopeOverlay.classList.add("opening"); // Nhịp 1: Bung sáp, lật nắp & rút ảnh lên
  setTimeout(() => {
    envelopeOverlay.classList.add("opened"); // Nhịp 2: Mờ dần và vào thiệp chính
    setTimeout(startScrollAnimations, 200);
  }, 1000);
});

musicToggle.addEventListener("click", () => {
  if (isPlaying) {
    bgMusic.pause();
    isPlaying = false;
    musicToggle.classList.remove("playing");
  } else {
    playMusic();
  }
});

// 3. ĐẾM NGƯỢC THÔNG MINH 2 MỐC THỜI GIAN
const partyDate = new Date("2027-01-16T16:30:00").getTime();
const ceremonyDate = new Date("2027-01-17T09:00:00").getTime();

function updateCountdown() {
  const now = new Date().getTime();
  let targetDate = partyDate;
  let titleText = "Đến Tiệc Cưới (16/01/2027)";

  if (now >= partyDate && now < ceremonyDate) {
    targetDate = ceremonyDate;
    titleText = "Đến Lễ Thành Hôn (17/01/2027)";
  } else if (now >= ceremonyDate) {
    document.getElementById("countdownTitle").textContent =
      "Hôn lễ đã diễn ra trọn vẹn!";
    document.getElementById("countdown").innerHTML =
      "<strong>Cảm ơn sự hiện diện của Quý khách!</strong>";
    return;
  }

  document.getElementById("countdownTitle").textContent = titleText;
  const distance = targetDate - now;

  const days = Math.floor(distance / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
  );
  const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((distance % (1000 * 60)) / 1000);

  document.getElementById("days").textContent = String(days).padStart(2, "0");
  document.getElementById("hours").textContent = String(hours).padStart(2, "0");
  document.getElementById("minutes").textContent = String(minutes).padStart(
    2,
    "0"
  );
  document.getElementById("seconds").textContent = String(seconds).padStart(
    2,
    "0"
  );
}
updateCountdown();
setInterval(updateCountdown, 1000);

// 4. POPUP QR & LIGHTBOX ALBUM
const qrModal = document.getElementById("qrModal");
document
  .getElementById("openQrBtn")
  .addEventListener("click", () => qrModal.classList.add("active"));
document
  .getElementById("closeQrModal")
  .addEventListener("click", () => qrModal.classList.remove("active"));
qrModal.addEventListener("click", (e) => {
  if (e.target === qrModal) qrModal.classList.remove("active");
});

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
document.querySelectorAll("#galleryGrid img").forEach((img) => {
  img.addEventListener("click", () => {
    lightboxImg.src = img.src;
    lightbox.classList.add("active");
  });
});
document
  .getElementById("lightboxClose")
  .addEventListener("click", () => lightbox.classList.remove("active"));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) lightbox.classList.remove("active");
});

// 5. KẾT NỐI FIREBASE FIRESTORE
const firebaseConfig = {
  apiKey: "AIzaSyBcDUgcnBM0TXS3J7XBJBXhDY3ez4B_I5k",
  authDomain: "thiep-cuoi-thang-nhan.firebaseapp.com",
  projectId: "thiep-cuoi-thang-nhan",
  storageBucket: "thiep-cuoi-thang-nhan.firebasestorage.app",
  messagingSenderId: "888719048250",
  appId: "1:888719048250:web:8647fa19ae3325dd787f03",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const wishesRef = collection(db, "wedding_wishes");

const wishForm = document.getElementById("wishForm");
const wishList = document.getElementById("wishList");
const submitBtn = document.getElementById("submitBtn");

wishForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  submitBtn.disabled = true;
  submitBtn.textContent = "Đang gửi...";

  try {
    await addDoc(wishesRef, {
      name: document.getElementById("guestName").value.trim(),
      attendance: document.getElementById("attendance").value,
      message: document.getElementById("guestMessage").value.trim(),
      createdAt: serverTimestamp(),
    });
    document.getElementById("guestMessage").value = "";
    alert("Cảm ơn bạn đã gửi lời chúc và xác nhận tham dự!");
  } catch (error) {
    console.error("Lỗi gửi lời chúc:", error);
    alert("Có lỗi xảy ra, vui lòng kiểm tra lại cấu hình Firebase!");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Gửi Lời Chúc & Xác Nhận";
  }
});

const q = query(wishesRef, orderBy("createdAt", "desc"));
onSnapshot(q, (snapshot) => {
  if (snapshot.empty) {
    wishList.innerHTML =
      '<p style="text-align: center; color: #888; font-size: 0.85rem;">Hãy là người đầu tiên gửi lời chúc!</p>';
    return;
  }

  wishList.innerHTML = "";
  snapshot.forEach((doc) => {
    const data = doc.data();
    const item = document.createElement("div");
    item.className = "wish-item";

    const header = document.createElement("div");
    header.className = "wish-header";

    const nameSpan = document.createElement("span");
    nameSpan.textContent = data.name;

    const badgeSpan = document.createElement("span");
    badgeSpan.className = "badge";
    badgeSpan.textContent = data.attendance;

    header.appendChild(nameSpan);
    header.appendChild(badgeSpan);

    const msgP = document.createElement("p");
    msgP.style.fontSize = "0.88rem";
    msgP.textContent = data.message;

    item.appendChild(header);
    item.appendChild(msgP);
    wishList.appendChild(item);
  });
});

document.addEventListener("contextmenu", (e) => {
  e.preventDefault();
});

// Chặn F12 và các tổ hợp phím mở DevTools / Xem mã nguồn
document.addEventListener("keydown", (e) => {
  if (
    e.key === "F12" ||
    (e.ctrlKey &&
      e.shiftKey &&
      ["I", "J", "C", "i", "j", "c"].includes(e.key)) ||
    (e.ctrlKey && ["U", "u"].includes(e.key)) ||
    (e.metaKey && e.altKey && ["I", "J", "C", "i", "j", "c"].includes(e.key)) // Hỗ trợ cả macOS
  ) {
    e.preventDefault();
  }
});

// ==========================================
// TỰ ĐỘNG CUỘN TỪ TỪ TỪ ĐẦU ĐẾN CUỐI TRANG
// ==========================================
let autoScrollId = null;
let isAutoScrolling = false;

function startAutoScroll() {
  if (isAutoScrolling) return;
  isAutoScrolling = true;

  // Tốc độ cuộn: 0.65 pixel mỗi khung hình (~40px/giây - êm dịu để kịp đọc chữ)
  // Muốn cuộn nhanh hơn thì tăng lên 1.0, chậm hơn thì giảm xuống 0.4
  const scrollSpeed = 0.55;
  let currentY = window.scrollY;

  function step() {
    if (!isAutoScrolling) return;

    currentY += scrollSpeed;
    window.scrollTo(0, currentY);

    // Tự động dừng khi đã chạm tới đáy trang
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 2) {
      stopAutoScroll();
      return;
    }

    autoScrollId = requestAnimationFrame(step);
  }

  autoScrollId = requestAnimationFrame(step);
}

function stopAutoScroll() {
  isAutoScrolling = false;
  if (autoScrollId) {
    cancelAnimationFrame(autoScrollId);
    autoScrollId = null;
  }
}

// Dừng tự động cuộn ngay khi khách chạm tay, lăn chuột hoặc gõ phím
["wheel", "touchstart", "keydown"].forEach((eventName) => {
  window.addEventListener(eventName, stopAutoScroll, { passive: true });
});

document.getElementById("openCardBtn").addEventListener("click", () => {
  playMusic();
  envelopeOverlay.classList.add("opening");
  setTimeout(() => {
    envelopeOverlay.classList.add("opened");
    setTimeout(startScrollAnimations, 200);
    // Bắt đầu cuộn từ từ sau 1.2 giây kể từ lúc mở thiệp
    setTimeout(startAutoScroll, 1000);
  }, 550);
});
