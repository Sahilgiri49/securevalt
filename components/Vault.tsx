import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Lock, Unlock, Upload, Eye, EyeOff, RefreshCw, ShieldCheck, AlertTriangle, X, Camera, 
  ShieldAlert, LogOut, Home, FileText, FileSpreadsheet, FileArchive, FileCode, FileImage, 
  File as FileIcon, Download, ExternalLink, Trash2, Copy, Check, SwitchCamera
} from 'lucide-react';
import { 
  encryptFile, decryptFile, calculatePasswordStrength, 
  formatFileSize, getFileCategory, FileCategory 
} from '../services/cryptoService';
import DatabaseWithRestApi from './ui/database-with-rest-api';
import { uploadRecord, fetchRecords, clearVault, hydrateRecordFromIPFS, deleteRecord } from '../services/storageService';
import { VaultRecord, VaultState, DecryptedFile } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast, getFriendlyErrorMessage } from '../context/ToastContext';

const MAX_FILE_SIZE_MB = 25;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const getCategoryDetails = (category: FileCategory) => {
  switch (category) {
    case 'pdf':
      return {
        icon: FileText,
        color: 'text-red-400',
        bgColor: 'bg-red-950/40',
        borderColor: 'border-red-800/60',
        badgeColor: 'bg-red-900/30 text-red-300 border-red-700/50',
        label: 'PDF Document'
      };
    case 'word':
      return {
        icon: FileText,
        color: 'text-blue-400',
        bgColor: 'bg-blue-950/40',
        borderColor: 'border-blue-800/60',
        badgeColor: 'bg-blue-900/30 text-blue-300 border-blue-700/50',
        label: 'Word Document'
      };
    case 'excel':
      return {
        icon: FileSpreadsheet,
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-950/40',
        borderColor: 'border-emerald-800/60',
        badgeColor: 'bg-emerald-900/30 text-emerald-300 border-emerald-700/50',
        label: 'Spreadsheet'
      };
    case 'powerpoint':
      return {
        icon: FileText,
        color: 'text-amber-400',
        bgColor: 'bg-amber-950/40',
        borderColor: 'border-amber-800/60',
        badgeColor: 'bg-amber-900/30 text-amber-300 border-amber-700/50',
        label: 'Presentation'
      };
    case 'text':
      return {
        icon: FileCode,
        color: 'text-cyan-400',
        bgColor: 'bg-cyan-950/40',
        borderColor: 'border-cyan-800/60',
        badgeColor: 'bg-cyan-900/30 text-cyan-300 border-cyan-700/50',
        label: 'Text Document'
      };
    case 'archive':
      return {
        icon: FileArchive,
        color: 'text-purple-400',
        bgColor: 'bg-purple-950/40',
        borderColor: 'border-purple-800/60',
        badgeColor: 'bg-purple-900/30 text-purple-300 border-purple-700/50',
        label: 'Archive (ZIP)'
      };
    case 'image':
      return {
        icon: FileImage,
        color: 'text-violet-400',
        bgColor: 'bg-violet-950/40',
        borderColor: 'border-violet-800/60',
        badgeColor: 'bg-violet-900/30 text-violet-300 border-violet-700/50',
        label: 'Image File'
      };
    default:
      return {
        icon: FileIcon,
        color: 'text-slate-400',
        bgColor: 'bg-slate-900/60',
        borderColor: 'border-slate-700',
        badgeColor: 'bg-slate-800 text-slate-300 border-slate-700',
        label: 'Document'
      };
  }
};

export const Vault: React.FC = () => {
  const { logout, userKey } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Camera State
  const [showCamera, setShowCamera] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isSwitchingCamera, setIsSwitchingCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Master Password Acknowledgment Modal State
  const [showPasswordWarningModal, setShowPasswordWarningModal] = useState(false);
  const [pwWarningChecked, setPwWarningChecked] = useState(false);

  // Global status only for Upload workflow
  const [uploadStatus, setUploadStatus] = useState<VaultState>(VaultState.IDLE);

  // Localized status for decryption
  const [decryptingId, setDecryptingId] = useState<string | null>(null);
  const [decryptionErrors, setDecryptionErrors] = useState<Record<string, string>>({});

  const [records, setRecords] = useState<VaultRecord[]>([]);
  const [decryptedFiles, setDecryptedFiles] = useState<DecryptedFile[]>([]);
  const [mainErrorMsg, setMainErrorMsg] = useState('');
  const [isFilteringMyData, setIsFilteringMyData] = useState(false);

  // Password Strength State
  const [pwStrength, setPwStrength] = useState({ score: 0, label: '', color: '' });

  // Initial Load isolated to userKey
  useEffect(() => {
    if (userKey) {
      loadRecords();
    } else {
      setRecords([]);
      setDecryptedFiles([]);
    }
  }, [userKey]);

  const copyUserKey = () => {
    if (userKey) {
      navigator.clipboard.writeText(userKey);
      setCopiedKey(true);
      toast.success('Isolated User Key copied to clipboard.');
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out securely.');
    } catch (error) {
      console.error("Failed to log out", error);
      toast.error(getFriendlyErrorMessage(error, 'Failed to log out.'));
    }
  };

  useEffect(() => {
    setPwStrength(calculatePasswordStrength(password));
  }, [password]);

  // Handle File Preview (only for images)
  useEffect(() => {
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [file]);

  const handleFileSelect = (selectedFile: File | null) => {
    setFileError(null);
    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      const errMsg = `File size (${formatFileSize(selectedFile.size)}) exceeds the ${MAX_FILE_SIZE_MB}MB limit for zero-knowledge IPFS encryption.`;
      setFileError(errMsg);
      toast.error(errMsg, 'File Too Large');
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  // Camera Logic with Rear/Front Camera Support
  const startCamera = async (requestedMode: 'environment' | 'user' = facingMode) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast.error('Camera API is not supported in this browser or requires HTTPS.', 'Camera Unavailable');
      return;
    }

    try {
      // Stop any active stream before opening a new one
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: requestedMode } },
          audio: false
        });
      } catch (constraintErr: any) {
        // Fallback if specific facingMode isn't supported (e.g. desktop webcam)
        if (constraintErr?.name === 'OverconstrainedError' || constraintErr?.name === 'NotFoundError') {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw constraintErr;
        }
      }

      setFacingMode(requestedMode);
      setCameraStream(stream);
      setShowCamera(true);
    } catch (err) {
      console.error("Error accessing camera:", err);
      toast.error(
        getFriendlyErrorMessage(err, 'Could not access camera. Please check permissions.'),
        'Camera Error'
      );
    }
  };

  const switchCamera = async () => {
    if (isSwitchingCamera) return;
    setIsSwitchingCamera(true);
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    await startCamera(nextMode);
    setIsSwitchingCamera(false);
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  useEffect(() => {
    if (showCamera && videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [showCamera, cameraStream]);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          if (blob) {
            const capturedFile = new File([blob], `camera_capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
            handleFileSelect(capturedFile);
            stopCamera();
            toast.success('Photo captured and ready to encrypt.', 'Photo Captured');
          } else {
            toast.error('Failed to capture photo from camera stream.', 'Capture Error');
          }
        }, 'image/jpeg', 0.92);
      }
    }
  };

  const loadRecords = async (showSyncToast = false) => {
    if (!userKey) return;
    try {
      const data = await fetchRecords(userKey);
      setRecords(data);
      if (showSyncToast) {
        toast.info(`Synced ${data.length} vault record${data.length === 1 ? '' : 's'}.`, 'Vault Synced');
      }
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to sync records from blockchain.'), 'Sync Error');
    }
  };

  const executeEncryptAndUpload = async () => {
    if (!file || !password || !userKey) return;

    if (pwStrength.score < 30) {
      if (!confirm("Your password is very weak. A strong password is required for this security vault. Continue anyway?")) {
        return;
      }
    }

    try {
      setMainErrorMsg('');
      setUploadStatus(VaultState.ENCRYPTING);

      // 1. Client Side Encryption bound to composite (password + userKey)
      const { encryptedData, metadata, hash } = await encryptFile(file, password, userKey);

      setUploadStatus(VaultState.UPLOADING);

      // 2. Upload to Pinata IPFS & Blockchain isolated to userKey
      await uploadRecord(encryptedData, metadata, hash, userKey);

      setUploadStatus(VaultState.SUCCESS);
      setFile(null);
      setFileError(null);
      await loadRecords();
      toast.success('File encrypted locally and uploaded to IPFS & Polygon.', 'Upload Complete');

      setTimeout(() => setUploadStatus(VaultState.IDLE), 2000);
    } catch (err: any) {
      console.error(err);
      const errMsg = getFriendlyErrorMessage(err, "Encryption or Upload failed.");
      setUploadStatus(VaultState.ERROR);
      setMainErrorMsg(errMsg);
      toast.error(errMsg, 'Upload Failed');
      setTimeout(() => setUploadStatus(VaultState.IDLE), 3500);
    }
  };

  const handleEncryptAndUpload = async () => {
    if (!file) {
      toast.warning('Please select a file or take a photo first.', 'No File Selected');
      return;
    }
    if (!password) {
      toast.warning('Please enter your Master Password before encrypting.', 'Master Password Required');
      return;
    }
    if (!userKey) return;

    const ackKey = `sv_pw_ack_${userKey}`;
    const hasAcknowledged = localStorage.getItem(ackKey) === 'true';
    if (!hasAcknowledged) {
      setPwWarningChecked(false);
      setShowPasswordWarningModal(true);
      return;
    }

    await executeEncryptAndUpload();
  };

  const handleConfirmPasswordWarning = async () => {
    if (!pwWarningChecked || !userKey) {
      toast.warning('Please check the confirmation box to proceed.', 'Confirmation Required');
      return;
    }
    localStorage.setItem(`sv_pw_ack_${userKey}`, 'true');
    setShowPasswordWarningModal(false);
    await executeEncryptAndUpload();
  };

  const handleDecryptView = async (record: VaultRecord) => {
    if (!password || !userKey) {
      setDecryptionErrors(prev => ({ ...prev, [record.id]: "Password required" }));
      toast.warning('Enter your Master Password above to decrypt this file.', 'Password Required');
      return;
    }

    try {
      if (decryptedFiles.find(d => d.id === record.id)) return;

      setDecryptingId(record.id);
      setDecryptionErrors(prev => ({ ...prev, [record.id]: "" }));

      await new Promise(r => setTimeout(r, 50));

      let { encryptedData, metadata } = record;

      // Hydrate from IPFS if missing (Fresh Browser Scenario)
      if (!encryptedData || !metadata.iv) {
        try {
          console.log("Fetching content from IPFS...", record.ipfsCid);
          const cloudData = await hydrateRecordFromIPFS(record.ipfsCid, userKey);
          encryptedData = cloudData.encryptedData;
          metadata = cloudData.metadata;

          // Update in-memory record
          setRecords(prev => prev.map(r => r.id === record.id ? { ...r, encryptedData, metadata } : r));
        } catch (ipfsErr) {
          console.error("IPFS Fetch Failed", ipfsErr);
          setDecryptionErrors(prev => ({ ...prev, [record.id]: "IPFS Network Error" }));
          toast.error('Could not fetch encrypted file from IPFS network.', 'IPFS Error');
          setDecryptingId(null);
          return;
        }
      }

      // Decrypt using composite (password + userKey)
      const url = await decryptFile(encryptedData, metadata, password, userKey);

      const fileName = metadata.fileName || `secure_file_${record.ipfsCid.slice(0, 8)}`;
      const mimeType = metadata.mimeType;
      const fileSize = metadata.fileSize;

      setDecryptedFiles(prev => [...prev, { id: record.id, dataUrl: url, fileName, mimeType, fileSize }]);
      toast.success(`Decrypted "${fileName}" successfully.`, 'Decrypted');
    } catch (err) {
      console.error(err);
      const errMsg = "Incorrect password or unauthorized user key";
      setDecryptionErrors(prev => ({ ...prev, [record.id]: errMsg }));
      toast.error('Decryption failed. Check that your Master Password is exact.', 'Wrong Password');
    } finally {
      setDecryptingId(null);
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    if (!userKey) return;
    if (!confirm("Are you sure you want to delete this file from your private vault?")) return;

    try {
      await deleteRecord(recordId, userKey);
      setRecords(prev => prev.filter(r => r.id !== recordId));
      setDecryptedFiles(prev => prev.filter(d => d.id !== recordId));
      toast.success('File deleted from your private vault.', 'Deleted');
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to delete file."), 'Delete Failed');
    }
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setFile(null);
    setFileError(null);
  };

  const handleMyDataFilter = async () => {
    if (!password || !userKey) {
      toast.warning('Enter your Master Password first to filter matching files.', 'Password Required');
      return;
    }

    setIsFilteringMyData(true);
    setMainErrorMsg('');
    const newDecryptedFiles: DecryptedFile[] = [];

    for (const record of records) {
      const existing = decryptedFiles.find(d => d.id === record.id);
      if (existing) continue;

      let { encryptedData, metadata } = record;

      if (!encryptedData || !metadata.iv) {
        try {
          const cloudData = await hydrateRecordFromIPFS(record.ipfsCid, userKey);
          encryptedData = cloudData.encryptedData;
          metadata = cloudData.metadata;
        } catch (ipfsErr) {
          continue;
        }
      }

      try {
        const url = await decryptFile(encryptedData, metadata, password, userKey);
        newDecryptedFiles.push({ 
          id: record.id, 
          dataUrl: url,
          fileName: metadata.fileName || `secure_file_${record.ipfsCid.slice(0, 8)}`,
          mimeType: metadata.mimeType,
          fileSize: metadata.fileSize
        });
      } catch (err) {
        // Skip decryption failure
      }
    }
    
    if (newDecryptedFiles.length > 0) {
      setDecryptedFiles(prev => [...prev, ...newDecryptedFiles]);
      toast.success(`Unlocked ${newDecryptedFiles.length} file${newDecryptedFiles.length === 1 ? '' : 's'} with your password.`, 'My Data');
    } else {
      toast.info('No additional files matched the entered Master Password.', 'No Matches');
    }

    setIsFilteringMyData(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 space-y-6 sm:space-y-8">

      {/* Header */}
      <div className="text-center space-y-4 pt-2 sm:pt-6 relative">
        <div className="flex items-center justify-end gap-2 sm:gap-3 sm:absolute sm:top-4 sm:right-0">
          <Link
            to="/"
            className="group flex items-center space-x-1.5 sm:space-x-2 px-3 sm:px-4 py-2 bg-slate-800/60 backdrop-blur-md hover:bg-slate-700/80 hover:text-white text-slate-300 rounded-xl transition-all duration-300 text-xs sm:text-sm font-semibold border border-slate-700 hover:border-slate-500 shadow-lg hover:-translate-y-0.5"
          >
            <Home className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" />
            <span>Home</span>
          </Link>
          <button
            onClick={handleLogout}
            className="group flex items-center space-x-1.5 sm:space-x-2 px-3 sm:px-4 py-2 bg-red-950/40 backdrop-blur-md hover:bg-red-900/60 hover:text-red-100 text-red-300 rounded-xl transition-all duration-300 text-xs sm:text-sm font-semibold border border-red-900/50 hover:border-red-500/50 shadow-lg shadow-red-900/10 hover:shadow-red-900/30 hover:-translate-y-0.5"
          >
            <LogOut className="w-4 h-4 text-red-400 group-hover:text-white transition-colors" />
            <span>Log Out</span>
          </button>
        </div>

        <div className="flex justify-center mb-2 sm:mb-4">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full blur opacity-25 group-hover:opacity-75 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative p-3 sm:p-4 bg-slate-900 rounded-full border border-slate-700 ring-1 ring-white/10">
              <ShieldCheck className="w-9 h-9 sm:w-12 sm:h-12 text-blue-400" />
            </div>
          </div>
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Privacy-Preserving Vault</h1>
          <p className="text-slate-400 mt-1.5 sm:mt-2 max-w-xl mx-auto text-xs sm:text-sm">
            End-to-End Encrypted Storage. Zero-Knowledge Architecture.
          </p>
          {userKey && (
            <div className="flex items-center justify-center gap-2 mt-4 px-2">
              <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-2xl sm:rounded-full bg-slate-900/90 border border-slate-700 backdrop-blur shadow-inner max-w-full">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="text-[11px] sm:text-xs text-slate-400">Isolated Key:</span>
                <span className="text-[11px] sm:text-xs font-mono font-bold text-blue-400 tracking-wider truncate max-w-[130px] sm:max-w-none">{userKey}</span>
                <button
                  type="button"
                  onClick={copyUserKey}
                  className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                  title="Copy isolated user key"
                >
                  {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span className="text-[10px] bg-blue-950 text-blue-300 px-2 py-0.5 rounded-full border border-blue-800/40">
                  Zero PII
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Control Panel */}
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
        <div className="grid md:grid-cols-2">

          {/* Left: Input & Key Gen */}
          <div className="p-4 sm:p-6 md:p-8 space-y-6 sm:space-y-8 border-b md:border-b-0 md:border-r border-slate-700">

            {/* Password Section */}
            <div>
              <div className="flex justify-between items-baseline mb-2">
                <label className="text-sm font-medium text-slate-300">Master Password</label>
                <span className={`text-xs font-mono px-2 py-0.5 rounded ${pwStrength.color} text-black font-bold opacity-80`}>
                  {pwStrength.label || 'REQUIRED'}
                </span>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter strong passphrase..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-3 px-4 pl-10 pr-12 text-white text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300 focus:outline-none"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="h-1.5 w-full bg-slate-700 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${pwStrength.color}`}
                  style={{ width: `${pwStrength.score}%` }}
                />
              </div>

              <div className="mt-3 flex items-start space-x-2.5 p-3 bg-amber-950/25 border border-amber-500/30 rounded-xl">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-200/90 leading-relaxed">
                  <strong>No Password Recovery:</strong> We never store your Master Password and <strong>cannot access your uploaded data</strong>. If you forget this password, there is <strong>no way to retrieve or access your files</strong>.
                </p>
              </div>
            </div>

            {/* File Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-slate-300">Secure Upload (Any Format)</label>
                <span className="text-[11px] font-mono text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
                  Limit: {MAX_FILE_SIZE_MB}MB
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <label className={`relative flex-1 cursor-pointer bg-slate-900 border-2 border-dashed rounded-lg min-h-[11rem] sm:h-44 transition-all group overflow-hidden
                    ${file ? 'border-blue-500 bg-slate-900/90' : 'border-slate-600 hover:border-slate-500 hover:bg-slate-800/60'}`}>
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="*/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp,.svg,.zip" 
                    onChange={(e) => handleFileSelect(e.target.files?.[0] || null)} 
                  />

                  {file ? (
                    (() => {
                      const category = getFileCategory(file.type, file.name);
                      const details = getCategoryDetails(category);
                      const IconComp = details.icon;

                      return (
                        <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-3 bg-slate-900/95">
                          {category === 'image' && previewUrl ? (
                            <img src={previewUrl} alt="Preview" className="w-full h-24 object-contain mb-1 rounded" />
                          ) : (
                            <div className={`p-3 rounded-xl ${details.bgColor} border ${details.borderColor} mb-2 shadow-lg`}>
                              <IconComp className={`w-8 h-8 ${details.color}`} />
                            </div>
                          )}
                          <p className="text-xs font-semibold text-white truncate max-w-[220px] text-center" title={file.name}>
                            {file.name}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${details.badgeColor}`}>
                              {details.label}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {formatFileSize(file.size)}
                            </span>
                          </div>
                          
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <span className="text-white text-xs font-medium bg-black/60 px-3 py-1 rounded-full border border-white/20">
                              Change File
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={clearFile}
                            className="absolute top-2 right-2 p-1.5 bg-red-500/80 hover:bg-red-600 text-white rounded-full transition-colors z-20 shadow-md"
                            title="Remove file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full min-h-[11rem] p-4 space-y-2.5">
                      <div className="p-3 bg-slate-800 rounded-full group-hover:bg-slate-700 transition-colors">
                        <Upload className="w-6 h-6 text-slate-400 group-hover:text-blue-400" />
                      </div>
                      <div className="text-center">
                        <span className="text-sm font-semibold text-slate-300 group-hover:text-white block">
                          Tap or Drop any file
                        </span>
                        <span className="text-[11px] text-slate-500 mt-1 block">
                          PDF, PPT, DOC, XLS, Images, etc. (Up to {MAX_FILE_SIZE_MB}MB)
                        </span>
                      </div>
                    </div>
                  )}
                </label>

                {/* Camera Button */}
                <button
                  type="button"
                  onClick={() => startCamera('environment')}
                  className="w-full sm:w-28 py-3.5 sm:py-0 bg-slate-800 border-2 border-slate-700 border-dashed rounded-lg hover:border-blue-500 hover:bg-slate-700 transition-all flex sm:flex-col items-center justify-center gap-2.5 sm:gap-2 group shrink-0"
                  title="Capture photo using rear or front camera"
                >
                  <div className="p-2 sm:p-2.5 bg-slate-700 rounded-full group-hover:bg-slate-600 transition-colors">
                    <Camera className="w-5 h-5 text-slate-300 group-hover:text-blue-400" />
                  </div>
                  <div className="text-left sm:text-center">
                    <span className="text-xs font-semibold text-slate-200 block">Camera</span>
                    <span className="text-[10px] text-slate-400 block">Rear / Front</span>
                  </div>
                </button>
              </div>

              {fileError && (
                <div className="mt-2.5 p-2.5 bg-red-900/30 border border-red-800/60 rounded-lg text-red-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{fileError}</span>
                </div>
              )}
            </div>

            <button
              onClick={handleEncryptAndUpload}
              disabled={!file || !password || uploadStatus !== VaultState.IDLE}
              className={`w-full py-4 rounded-lg font-bold shadow-xl flex items-center justify-center space-x-2 transition-all transform active:scale-95
                ${!file || !password
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed opacity-50'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20'}`}
            >
              {uploadStatus === VaultState.ENCRYPTING ? (
                <><RefreshCw className="w-5 h-5 animate-spin" /><span>Deriving Key & Encrypting...</span></>
              ) : uploadStatus === VaultState.UPLOADING ? (
                <><RefreshCw className="w-5 h-5 animate-spin" /><span>Minting to Polygon Blockchain...</span></>
              ) : (
                <><Lock className="w-5 h-5" /><span>Encrypt & Mint</span></>
              )}
            </button>

            {uploadStatus === VaultState.SUCCESS && (
              <div className="p-3 bg-green-900/30 border border-green-800 rounded text-green-400 text-sm text-center">
                Encryption Successful. IPFS CID generated.
              </div>
            )}
            {uploadStatus === VaultState.ERROR && (
              <div className="p-3 bg-red-900/30 border border-red-800 rounded text-red-400 text-sm text-center flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4" /> {mainErrorMsg}
              </div>
            )}
          </div>

          {/* Right: Security Diagram / Info */}
          {/* Right: Security Diagram / Info */}
          <div className="bg-slate-950 p-4 md:p-8 flex flex-col justify-center border-l border-slate-800">
            <div className="flex justify-center transform scale-90 md:scale-100">
              <DatabaseWithRestApi
                className=""
                lightColor="#a855f7"
                title="ACTIVE SESSION"
                buttonTexts={{ first: "Validating", second: "Encrypted" }}
                circleText="SECURE"
              />
            </div>
          </div>

        </div>
      </div>

      {/* Gallery Section */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
            <h2 className="text-lg sm:text-xl font-semibold text-white">Your Encrypted Vault</h2>
            <button
              onClick={() => loadRecords(true)}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full text-blue-400 transition-colors"
              title="Sync from Blockchain"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleMyDataFilter}
              disabled={!password || isFilteringMyData || records.length === 0}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg flex items-center transition-all ${
                !password || isFilteringMyData || records.length === 0
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-50'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
              }`}
            >
              {isFilteringMyData ? (
                <><RefreshCw className="w-4 h-4 animate-spin mr-1.5" /><span>Filtering...</span></>
              ) : (
                <><ShieldCheck className="w-4 h-4 mr-1.5" /><span>My Data</span></>
              )}
            </button>
          </div>
          <button
            onClick={() => {
              if (confirm("Are you sure? This will remove all items from your local view for this user.\n\n(Cloud-pinned data can be re-synced)")) {
                if (userKey) clearVault(userKey);
                setDecryptedFiles([]);
                setRecords([]);
                toast.info('Local vault view cleared.', 'Local Storage Cleared');
              }
            }}
            className="text-xs text-red-500 hover:text-red-400 underline underline-offset-4 flex items-center transition-colors"
          >
            <RefreshCw className="w-3 h-3 mr-1" /> Delete Local Storage
          </button>
        </div>

        {records.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-slate-800 rounded-xl bg-slate-900/50">
            <ShieldCheck className="w-12 h-12 text-slate-700 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">Vault is empty.</p>
            <p className="text-slate-600 text-sm mt-1">Upload any file (PDF, PPT, DOC, XLS, images, etc.) to start securing your data.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {records.map(record => {
              const isDecrypted = decryptedFiles.find(d => d.id === record.id);
              const isDecrypting = decryptingId === record.id;
              const error = decryptionErrors[record.id];
              const isCloudOnly = !record.encryptedData;

              // Determine file details & category
              const resolvedFileName = isDecrypted?.fileName || record.metadata?.fileName;
              const resolvedMime = isDecrypted?.mimeType || record.metadata?.mimeType;
              const resolvedSize = isDecrypted?.fileSize || record.metadata?.fileSize;
              const category = getFileCategory(resolvedMime, resolvedFileName);
              const details = getCategoryDetails(category);
              const CategoryIcon = details.icon;

              return (
                <div key={record.id} className={`group bg-slate-800 border border-slate-700 rounded-xl overflow-hidden hover:border-blue-500/30 transition-all hover:shadow-xl hover:shadow-blue-900/10 flex flex-col ${isCloudOnly ? 'opacity-60 grayscale' : ''}`}>
                  {/* Visual Representation */}
                  <div className="h-56 bg-slate-900 flex items-center justify-center relative overflow-hidden shrink-0">
                    {isDecrypted ? (
                      category === 'image' ? (
                        <div className="w-full h-full relative group/img">
                          <img src={isDecrypted.dataUrl} className="w-full h-full object-contain bg-slate-950 p-2" alt={resolvedFileName || "Decrypted"} />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <a
                              href={isDecrypted.dataUrl}
                              download={resolvedFileName || `decrypted_image_${record.id.slice(0, 6)}.png`}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-lg"
                            >
                              <Download className="w-3.5 h-3.5" /> Download
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className={`w-full h-full flex flex-col items-center justify-center p-6 ${details.bgColor} relative`}>
                          <div className={`p-4 rounded-2xl bg-slate-900/80 border ${details.borderColor} shadow-2xl mb-3`}>
                            <CategoryIcon className={`w-12 h-12 ${details.color}`} />
                          </div>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border ${details.badgeColor} mb-2`}>
                            {details.label}
                          </span>
                          <p className="text-sm font-semibold text-white truncate max-w-[200px] text-center" title={resolvedFileName}>
                            {resolvedFileName || 'Decrypted Document'}
                          </p>
                          {resolvedSize && (
                            <span className="text-[11px] font-mono text-slate-400 mt-1">
                              {formatFileSize(resolvedSize)}
                            </span>
                          )}
                        </div>
                      )
                    ) : (
                      <>
                        {/* Matrix-like animation background */}
                        <div className="absolute inset-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80')] bg-cover"></div>
                        <div className="flex flex-col items-center text-slate-600 z-10">
                          {isDecrypting ? (
                            <div className="flex flex-col items-center">
                              <RefreshCw className="w-10 h-10 text-blue-500 animate-spin mb-3" />
                              <span className="text-xs text-blue-400 font-mono">Decrypting Zero-Knowledge Blob...</span>
                            </div>
                          ) : (
                            <>
                              <div className="p-3 bg-slate-800 rounded-full mb-3 border border-slate-700 shadow-xl">
                                <Lock className="w-8 h-8 text-blue-500" />
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] uppercase tracking-[0.2em] font-mono text-slate-400">Encrypted</span>
                                {record.metadata?.mimeType && (
                                  <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${details.badgeColor}`}>
                                    {category}
                                  </span>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </>
                    )}

                    {/* Status Badge & Delete Control */}
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
                      <div className="px-2 py-1 bg-black/60 backdrop-blur-md rounded border border-white/10 text-[10px] text-slate-300 font-mono">
                        {record.timestamp ? new Date(record.timestamp).toLocaleDateString() : 'Unknown Date'}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteRecord(record.id);
                        }}
                        className="p-1 bg-black/60 hover:bg-red-600/90 text-slate-400 hover:text-white rounded border border-white/10 backdrop-blur-md transition-colors shadow"
                        title="Delete file from private vault"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* File Size Badge if known */}
                    {resolvedSize && (
                      <div className="absolute top-3 left-3 px-2 py-0.5 bg-slate-900/80 backdrop-blur-md rounded border border-white/10 text-[10px] text-slate-300 font-mono">
                        {formatFileSize(resolvedSize)}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-5 flex flex-col flex-1">
                    <div className="space-y-3 mb-5 flex-1">
                      {resolvedFileName && (
                        <div>
                          <p className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">File Name</p>
                          <p className="text-xs font-semibold text-white truncate opacity-90 mt-0.5" title={resolvedFileName}>
                            {resolvedFileName}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">Blockchain Ref (IPFS CID)</p>
                        <p className="text-xs font-mono text-slate-300 truncate opacity-80 mt-1" title={record.ipfsCid}>{record.ipfsCid}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">Integrity Hash (SHA-256)</p>
                        <p className="text-[10px] font-mono text-blue-400 truncate opacity-80 mt-1 bg-blue-900/20 p-1 rounded border border-blue-900/30" title={record.hash}>{record.hash}</p>
                      </div>

                      {/* Storage Status Indicator */}
                      <div className="flex items-center space-x-2 mt-2">
                        {!record.encryptedData ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-purple-900/30 text-purple-400 border border-purple-800">
                            <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>
                            Cloud Only (IPFS)
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-900/30 text-emerald-400 border border-emerald-800">
                            <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" /></svg>
                            On Device
                          </span>
                        )}
                      </div>

                      {error && (
                        <div className="p-2 bg-red-900/20 border border-red-900/50 rounded text-red-400 text-xs flex items-center animate-pulse">
                          <AlertTriangle className="w-3 h-3 mr-2" />
                          {error}
                        </div>
                      )}
                    </div>

                    {!isDecrypted ? (
                      <button
                        onClick={() => handleDecryptView(record)}
                        disabled={isDecrypting}
                        className={`w-full py-2.5 text-sm font-medium rounded transition-all flex items-center justify-center space-x-2 
                                            ${isDecrypting
                            ? 'bg-slate-800 text-slate-500 cursor-wait'
                            : 'bg-slate-700 hover:bg-blue-600 text-white hover:shadow-lg hover:shadow-blue-500/20'}`}
                      >
                        {isDecrypting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}
                        <span>{isDecrypting ? 'Verifying Key...' : 'Decrypt Content'}</span>
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <div className="w-full py-2 bg-green-900/20 border border-green-900/50 text-green-400 text-xs font-medium rounded flex items-center justify-center space-x-2">
                          <Eye className="w-4 h-4" />
                          <span>Decrypted & Verified</span>
                        </div>
                        <div className="flex gap-2">
                          {(category === 'pdf' || category === 'image' || category === 'text') && (
                            <a
                              href={isDecrypted.dataUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 hover:text-white text-xs font-medium rounded flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open</span>
                            </a>
                          )}
                          <a
                            href={isDecrypted.dataUrl}
                            download={resolvedFileName || `decrypted_file_${record.id.slice(0, 8)}`}
                            className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded flex items-center justify-center gap-1.5 transition-all shadow-md shadow-blue-600/20"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Camera Modal */}
      {showCamera && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl max-w-lg w-full flex flex-col max-h-[92vh]">
            <div className="p-3.5 sm:p-4 border-b border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-blue-500" />
                <h3 className="text-white font-semibold text-sm sm:text-base">Take Photo</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {facingMode === 'environment' ? 'Rear' : 'Front'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={switchCamera}
                  disabled={isSwitchingCamera}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors disabled:opacity-50"
                  title="Switch between Rear and Front camera"
                >
                  <SwitchCamera className={`w-4 h-4 text-blue-400 ${isSwitchingCamera ? 'animate-spin' : ''}`} />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  aria-label="Close camera"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative aspect-[3/4] sm:aspect-video max-h-[62vh] bg-black overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
              />
              <canvas ref={canvasRef} className="hidden" />
            </div>

            <div className="p-4 flex items-center justify-center gap-6 bg-slate-800/60">
              <button
                type="button"
                onClick={switchCamera}
                disabled={isSwitchingCamera}
                className="p-3 rounded-full bg-slate-700/80 hover:bg-slate-600 text-white transition-all active:scale-95"
                title="Switch Camera"
                aria-label="Switch between rear and front camera"
              >
                <SwitchCamera className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={capturePhoto}
                className="w-16 h-16 rounded-full border-4 border-white/25 flex items-center justify-center bg-red-600 hover:bg-red-500 transition-all active:scale-95 shadow-lg"
                aria-label="Capture photo"
              >
                <div className="w-6 h-6 bg-white rounded-full"></div>
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="p-3 rounded-full bg-slate-700/80 hover:bg-slate-600 text-slate-200 transition-all active:scale-95"
                title="Cancel"
                aria-label="Cancel camera"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Master Password Irreversibility Confirmation Modal */}
      {showPasswordWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center gap-3 bg-amber-950/20">
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30">
                <ShieldAlert className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">Before You Encrypt</h3>
                <p className="text-xs text-amber-300/80">Read this carefully before using a Master Password</p>
              </div>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <strong className="text-white block mb-1">1. We Cannot Access Your Data</strong>
                  <span className="text-slate-400">Your file is encrypted locally on your device. Neither SecureVault nor anyone else can view or access your uploaded data.</span>
                </div>
                <div className="p-3 rounded-xl bg-red-950/25 border border-red-500/30">
                  <strong className="text-red-300 block mb-1">2. No Password Recovery</strong>
                  <span className="text-red-200/80">If you forget this Master Password, there is <strong>NO way to retrieve or access your data</strong>. Write it down or save it in a password manager.</span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={pwWarningChecked}
                  onChange={(e) => setPwWarningChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500 shrink-0"
                />
                <span className="text-xs text-slate-300">
                  I understand that only I can access my data, and if I forget my Master Password, my files cannot be recovered.
                </span>
              </label>
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex flex-col-reverse sm:flex-row justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowPasswordWarningModal(false)}
                className="px-4 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleConfirmPasswordWarning}
                className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg"
              >
                I Understand, Encrypt & Upload
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};