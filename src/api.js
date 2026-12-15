// One place for all requests to the server.
import axios from "axios";

const api = axios.create({ baseURL: "https://sms-backend-production-c0debbb2.up.railway.app/api" });

// Attach the saved login token to every request.
api.interceptors.request.use(function (config) {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = "Bearer " + token;
  }
  return config;
});

// If the token has expired, send the person back to the login page.
api.interceptors.response.use(
  function (response) {
    return response;
  },
  function (error) {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Pulls a readable message out of any error.
export function errorText(err) {
  if (err.response && err.response.data && err.response.data.message) {
    return err.response.data.message;
  }
  return "Could not reach the server. Is it running?";
}

// The link to an uploaded file. New uploads are stored on Cloudinary and the
// database holds the full https link. The fl_attachment flag makes Cloudinary
// send the file as a download instead of showing it in the browser.
// Older records that only hold a file name fall back to the server's
// /uploads folder.
export function fileUrl(file) {
  if (!file) return "";
  if (/^https?:\/\//i.test(file)) {
    return file.includes("/upload/") && !file.includes("fl_attachment")
      ? file.replace("/upload/", "/upload/fl_attachment/")
      : file;
  }
  return api.defaults.baseURL.replace(/\/api\/?$/, "") + "/uploads/" + file;
}

// Downloads an uploaded file. For Cloudinary files the server first signs a
// short-lived download link (so PDFs work even when public PDF delivery is
// blocked), then the browser saves the file.
export async function downloadFile(file) {
  if (!file) return;

  if (!/^https?:\/\//i.test(file)) {
    window.open(fileUrl(file), "_blank");
    return;
  }

  try {
    const res = await api.get("/files/link", { params: { url: file } });
    window.location.assign(res.data.url);
  } catch (err) {
    window.alert(errorText(err));
  }
}

// Saves any file the server builds (Excel templates and so on). Same idea as
// downloadPdf below: the login travels with the request.
export async function downloadApiFile(path, params, filename) {
  try {
    const res = await api.get(path, { params: params || {}, responseType: "blob" });
    const blobUrl = window.URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  } catch (err) {
    window.alert("Could not download the file.");
  }
}

// Downloads a PDF the server builds (e.g. a timetable). The request carries
// the login, so the server decides who may download what. When it refuses,
// the answer arrives as a blob, so the message is read out of it.
export async function downloadPdf(path, params, filename) {
  try {
    const res = await api.get(path, { params: params || {}, responseType: "blob" });

    const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename || "download.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  } catch (err) {
    let message = "Could not download the PDF.";
    try {
      const text = await err.response.data.text();
      message = JSON.parse(text).message || message;
    } catch (e) {
      // keep the default message
    }
    window.alert(message);
  }
}

export default api;
