import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { EDITORIAL_EASE, SpotlightCard, MarqueeStrip } from './ui/editorial-motion';
import { CipherRingSVG, NetworkMeshSVG, CornerCrosshair } from './ui/vault-motion-svgs';
import {
  Lock, Unlock, Upload, Eye, EyeOff, RefreshCw, ShieldCheck, AlertTriangle, X, Camera,
  ShieldAlert, LogOut, Home, FileText, FileSpreadsheet, FileArchive, FileCode, FileImage,
  File as FileIcon, Download, ExternalLink, Trash2, Copy, Check, SwitchCamera, ArrowLeft,
  FolderLock, UploadCloud, KeyRound, Maximize2
} from 'lucide-react';
import {
  encryptFile, decryptFile, calculatePasswordStrength,
  formatFileSize, getFileCategory, FileCategory
} from '../services/cryptoService';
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
        color: 'text-neutral-400',
        bgColor: 'bg-neutral-900/60',
        borderColor: 'border-neutral-700',
        badgeColor: 'bg-neutral-800 text-neutral-300 border-neutral-700',
        label: 'Document'
      };
  }
};

type VaultMode = 'choose' | 'store' | 'access';

type PendingPasswordAction =
  | { type: 'encrypt' }
  | { type: 'decrypt'; record: VaultRecord }
  | null;

export const Vault: React.FC = () => {
  const { logout, userKey } = useAuth();
  const toast = useToast();

  // Navigation / Mode state
  const [activeMode, setActiveMode] = useState<VaultMode>('choose');
  const [recordsLoaded, setRecordsLoaded] = useState(false);

  // First-time Master Password Creation state
  const [hasCreatedMasterPw, setHasCreatedMasterPw] = useState<boolean>(true);
  const [showCreateMasterModal, setShowCreateMasterModal] = useState(false);
  const [newMasterPw, setNewMasterPw] = useState('');
  const [confirmNewMasterPw, setConfirmNewMasterPw] = useState('');
  const [showNewMasterPw, setShowNewMasterPw] = useState(false);
  const [createPwAck, setCreatePwAck] = useState(false);
  const [rememberOnCreate, setRememberOnCreate] = useState(false);
  const [newPwStrength, setNewPwStrength] = useState({ score: 0, label: '', color: '' });

  // Session Remember Password state (persists until logout)
  const [rememberSessionPw, setRememberSessionPw] = useState(false);
  const [sessionPassword, setSessionPassword] = useState<string | null>(null);

  // On-demand Master Password Prompt Modal (for Encrypt or Decrypt)
  const [pendingAction, setPendingAction] = useState<PendingPasswordAction>(null);
  const [promptPassword, setPromptPassword] = useState('');
  const [showPromptPassword, setShowPromptPassword] = useState(false);
  const [promptError, setPromptError] = useState('');

  // File / Upload state
  const [copiedKey, setCopiedKey] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<VaultState>(VaultState.IDLE);
  const [mainErrorMsg, setMainErrorMsg] = useState('');

  // Camera state
  const [showCamera, setShowCamera] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isSwitchingCamera, setIsSwitchingCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Vault Records & Decryption state
  const [records, setRecords] = useState<VaultRecord[]>([]);
  const [decryptedFiles, setDecryptedFiles] = useState<DecryptedFile[]>([]);
  const [decryptingId, setDecryptingId] = useState<string | null>(null);
  const [decryptionErrors, setDecryptionErrors] = useState<Record<string, string>>({});

  // Single-item Animated Big Viewer Modal
  const [viewingFileId, setViewingFileId] = useState<string | null>(null);

  // Sync new password strength meter
  useEffect(() => {
    setNewPwStrength(calculatePasswordStrength(newMasterPw));
  }, [newMasterPw]);

  // Initial Load isolated to userKey
  useEffect(() => {
    let cancelled = false;

    const initVault = async () => {
      if (!userKey) {
        setRecords([]);
        setDecryptedFiles([]);
        setSessionPassword(null);
        setRememberSessionPw(false);
        setRecordsLoaded(false);
        return;
      }

      // Restore session remember state if any
      const savedRemember = sessionStorage.getItem(`sv_remember_pw_${userKey}`) === 'true';
      const savedPw = sessionStorage.getItem(`sv_session_pw_${userKey}`);
      setRememberSessionPw(savedRemember);
      setSessionPassword(savedRemember && savedPw ? savedPw : null);

      try {
        const data = await fetchRecords(userKey);
        if (cancelled) return;
        setRecords(data);
        setRecordsLoaded(true);

        const createdKey = `sv_master_created_${userKey}`;
        const alreadyCreated = localStorage.getItem(createdKey) === 'true' || data.length > 0;
        if (alreadyCreated) {
          localStorage.setItem(createdKey, 'true');
          setHasCreatedMasterPw(true);
          setShowCreateMasterModal(false);
        } else {
          setHasCreatedMasterPw(false);
          setShowCreateMasterModal(true);
        }
      } catch (err) {
        if (!cancelled) {
          setRecordsLoaded(true);
          toast.error(getFriendlyErrorMessage(err, 'Failed to load vault records.'), 'Load Error');
        }
      }
    };

    initVault();
    return () => {
      cancelled = true;
    };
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
      if (userKey) {
        sessionStorage.removeItem(`sv_session_pw_${userKey}`);
        sessionStorage.removeItem(`sv_remember_pw_${userKey}`);
      }
      setSessionPassword(null);
      setRememberSessionPw(false);
      await logout();
      toast.success('Logged out securely.');
    } catch (error) {
      console.error("Failed to log out", error);
      toast.error(getFriendlyErrorMessage(error, 'Failed to log out.'));
    }
  };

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

  // First-time Master Password Creation Handler
  const handleCreateMasterPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userKey) return;

    if (newMasterPw.length < 6) {
      toast.warning('Please choose a Master Password with at least 6 characters.', 'Password Too Short');
      return;
    }
    if (newMasterPw !== confirmNewMasterPw) {
      toast.error('Master Passwords do not match.', 'Mismatch');
      return;
    }
    if (!createPwAck) {
      toast.warning('Please acknowledge the No Password Recovery notice.', 'Confirmation Required');
      return;
    }

    localStorage.setItem(`sv_master_created_${userKey}`, 'true');
    setHasCreatedMasterPw(true);
    setShowCreateMasterModal(false);

    if (rememberOnCreate) {
      setRememberSessionPw(true);
      setSessionPassword(newMasterPw);
      sessionStorage.setItem(`sv_remember_pw_${userKey}`, 'true');
      sessionStorage.setItem(`sv_session_pw_${userKey}`, newMasterPw);
    }

    setNewMasterPw('');
    setConfirmNewMasterPw('');
    toast.success('Master Password created! You can now store and access your encrypted files.', 'Vault Ready');
  };

  // Gate mode selection for first-time users who closed the creation modal
  const handleSelectMode = (mode: VaultMode) => {
    if (mode !== 'choose' && !hasCreatedMasterPw) {
      toast.info('Please create your Master Password first before storing or accessing files.', 'Setup Required');
      setShowCreateMasterModal(true);
      return;
    }
    setActiveMode(mode);
  };

  // Execute Encryption with provided password
  const executeEncryptAndUpload = async (pwToUse: string) => {
    if (!file || !pwToUse || !userKey) return;

    try {
      setMainErrorMsg('');
      setUploadStatus(VaultState.ENCRYPTING);

      const { encryptedData, metadata, hash } = await encryptFile(file, pwToUse, userKey);

      setUploadStatus(VaultState.UPLOADING);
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

  const handleClickEncryptAndMint = async () => {
    if (!hasCreatedMasterPw) {
      toast.info('Create your Master Password first before storing files.', 'Setup Required');
      setShowCreateMasterModal(true);
      return;
    }
    if (!file) {
      toast.warning('Please select a file or take a photo first.', 'No File Selected');
      return;
    }
    if (rememberSessionPw && sessionPassword) {
      await executeEncryptAndUpload(sessionPassword);
    } else {
      setPromptPassword('');
      setPromptError('');
      setPendingAction({ type: 'encrypt' });
    }
  };

  // Execute Decryption with provided password
  const executeDecryptAndView = async (record: VaultRecord, pwToUse: string): Promise<boolean> => {
    if (!pwToUse || !userKey) return false;

    try {
      const existing = decryptedFiles.find(d => d.id === record.id);
      if (existing) {
        setViewingFileId(record.id);
        return true;
      }

      setDecryptingId(record.id);
      setDecryptionErrors(prev => ({ ...prev, [record.id]: "" }));

      await new Promise(r => setTimeout(r, 50));

      let { encryptedData, metadata } = record;

      if (!encryptedData || !metadata.iv) {
        try {
          const cloudData = await hydrateRecordFromIPFS(record.ipfsCid, userKey);
          encryptedData = cloudData.encryptedData;
          metadata = cloudData.metadata;
          setRecords(prev => prev.map(r => r.id === record.id ? { ...r, encryptedData, metadata } : r));
        } catch (ipfsErr) {
          console.error("IPFS Fetch Failed", ipfsErr);
          setDecryptionErrors(prev => ({ ...prev, [record.id]: "IPFS Network Error" }));
          toast.error('Could not fetch encrypted file from IPFS network.', 'IPFS Error');
          setDecryptingId(null);
          return false;
        }
      }

      const url = await decryptFile(encryptedData, metadata, pwToUse, userKey);
      const fileName = metadata.fileName || `secure_file_${record.ipfsCid.slice(0, 8)}`;
      const mimeType = metadata.mimeType;
      const fileSize = metadata.fileSize;

      setDecryptedFiles(prev => [...prev, { id: record.id, dataUrl: url, fileName, mimeType, fileSize }]);
      setViewingFileId(record.id);
      toast.success(`Decrypted "${fileName}" successfully.`, 'Decrypted');
      return true;
    } catch (err) {
      console.error(err);
      const errMsg = "Incorrect Master Password";
      setDecryptionErrors(prev => ({ ...prev, [record.id]: errMsg }));
      toast.error('Decryption failed. Please check your Master Password.', 'Wrong Password');
      return false;
    } finally {
      setDecryptingId(null);
    }
  };

  const handleSelectRecordToView = async (record: VaultRecord) => {
    if (!hasCreatedMasterPw) {
      toast.info('Create your Master Password first before accessing files.', 'Setup Required');
      setShowCreateMasterModal(true);
      return;
    }

    const existing = decryptedFiles.find(d => d.id === record.id);
    if (existing) {
      setViewingFileId(record.id);
      return;
    }

    if (rememberSessionPw && sessionPassword) {
      const ok = await executeDecryptAndView(record, sessionPassword);
      if (!ok) {
        // If stored session password didn't match this file, prompt user
        setPromptPassword('');
        setPromptError('Session password did not unlock this file. Enter the Master Password for this file.');
        setPendingAction({ type: 'decrypt', record });
      }
    } else {
      setPromptPassword('');
      setPromptError('');
      setPendingAction({ type: 'decrypt', record });
    }
  };

  const handleSubmitPasswordPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction || !userKey) return;
    if (!promptPassword.trim()) {
      setPromptError('Please enter your Master Password.');
      return;
    }

    // Persist checkbox state for this session (until logout)
    sessionStorage.setItem(`sv_remember_pw_${userKey}`, rememberSessionPw ? 'true' : 'false');
    if (rememberSessionPw) {
      setSessionPassword(promptPassword);
      sessionStorage.setItem(`sv_session_pw_${userKey}`, promptPassword);
    } else {
      setSessionPassword(null);
      sessionStorage.removeItem(`sv_session_pw_${userKey}`);
    }

    const action = pendingAction;
    const pw = promptPassword;
    setPendingAction(null);
    setPromptPassword('');
    setPromptError('');

    if (action.type === 'encrypt') {
      await executeEncryptAndUpload(pw);
    } else if (action.type === 'decrypt') {
      await executeDecryptAndView(action.record, pw);
    }
  };

  const handleRememberCheckboxChange = (checked: boolean) => {
    setRememberSessionPw(checked);
    if (userKey) {
      sessionStorage.setItem(`sv_remember_pw_${userKey}`, checked ? 'true' : 'false');
      if (!checked) {
        setSessionPassword(null);
        sessionStorage.removeItem(`sv_session_pw_${userKey}`);
      }
    }
  };

  const handleHideDecryptedFile = (recordId: string) => {
    setDecryptedFiles(prev => prev.filter(d => d.id !== recordId));
    if (viewingFileId === recordId) {
      setViewingFileId(null);
    }
    toast.info('File hidden and locked back to encrypted state.', 'Hidden');
  };

  const handleHideAllFiles = () => {
    setDecryptedFiles([]);
    setViewingFileId(null);
    toast.info('All viewed files have been hidden and locked.', 'Vault Locked');
  };

  const handleDeleteRecord = async (recordId: string) => {
    if (!userKey) return;
    if (!confirm("Are you sure you want to delete this file from your private vault?")) return;

    try {
      await deleteRecord(recordId, userKey);
      setRecords(prev => prev.filter(r => r.id !== recordId));
      setDecryptedFiles(prev => prev.filter(d => d.id !== recordId));
      if (viewingFileId === recordId) setViewingFileId(null);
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

  // Resolve currently viewed item for the animated Big Viewer Modal
  const viewingDecrypted = viewingFileId ? decryptedFiles.find(d => d.id === viewingFileId) : null;
  const viewingRecord = viewingFileId ? records.find(r => r.id === viewingFileId) : null;
  const viewingCategory = viewingDecrypted ? getFileCategory(viewingDecrypted.mimeType, viewingDecrypted.fileName) : 'other';
  const viewingDetails = getCategoryDetails(viewingCategory);
  const ViewingIcon = viewingDetails.icon;

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 space-y-6 sm:space-y-8">

      {/* Header */}
      <div className="text-center space-y-4 pt-2 sm:pt-6 relative">
        <div className="flex items-center justify-end gap-2 sm:gap-3 sm:absolute sm:top-4 sm:right-0">
          <Link
            to="/"
            className="group flex items-center space-x-1.5 sm:space-x-2 px-3.5 sm:px-4 py-2 bg-neutral-900/70 backdrop-blur-md hover:bg-neutral-800 hover:text-[#f5f5f5] text-neutral-300 rounded-full transition-all duration-200 text-xs sm:text-sm font-semibold border border-neutral-800 hover:border-neutral-600"
          >
            <Home className="w-4 h-4 text-neutral-400 group-hover:text-[#f5f5f5] transition-colors" />
            <span>Home</span>
          </Link>
          <button
            onClick={handleLogout}
            className="group flex items-center space-x-1.5 sm:space-x-2 px-3.5 sm:px-4 py-2 bg-red-950/40 backdrop-blur-md hover:bg-red-900/60 hover:text-red-100 text-red-300 rounded-full transition-all duration-200 text-xs sm:text-sm font-semibold border border-red-900/50 hover:border-red-500/50"
          >
            <LogOut className="w-4 h-4 text-red-400 group-hover:text-white transition-colors" />
            <span>Log Out</span>
          </button>
        </div>

        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
          className="relative flex justify-center items-center mb-2 sm:mb-4 py-4"
        >
          <CipherRingSVG
            size={210}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-40"
          />
          <div className="relative z-10 p-3.5 sm:p-4 bg-[#f5f5f5] text-[#0a0a0a] rounded-full shadow-[0_0_60px_-10px_rgba(255,255,255,0.3)]">
            <ShieldCheck className="w-9 h-9 sm:w-11 sm:h-11" />
          </div>
        </motion.div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-neutral-400 mb-1">SecureVault</p>
          <h1 className="font-display text-2xl sm:text-4xl uppercase text-[#f5f5f5]">Privacy-Preserving Vault</h1>
          <p className="text-neutral-400 mt-1.5 sm:mt-2 max-w-xl mx-auto text-xs sm:text-sm">
            End-to-End Encrypted Storage. Zero-Knowledge Architecture.
          </p>
          {userKey && (
            <div className="flex items-center justify-center gap-2 mt-4 px-2">
              <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-2xl sm:rounded-full bg-neutral-900/90 border border-neutral-700 backdrop-blur shadow-inner max-w-full">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="text-[11px] sm:text-xs text-neutral-400">Isolated Key:</span>
                <span className="text-[11px] sm:text-xs font-mono font-bold text-[#f5f5f5] tracking-wider truncate max-w-[130px] sm:max-w-none">{userKey}</span>
                <button
                  type="button"
                  onClick={copyUserKey}
                  className="p-1 hover:bg-neutral-800 rounded text-neutral-400 hover:text-[#f5f5f5] transition-colors"
                  title="Copy isolated user key"
                >
                  {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span className="text-[10px] bg-[#f5f5f5] text-[#0a0a0a] font-semibold px-2 py-0.5 rounded-full">
                  Zero PII
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* First-Time Master Password Setup Banner (shown if user closed the dialog without creating one) */}
      {recordsLoaded && !hasCreatedMasterPw && (
        <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 shrink-0">
              <KeyRound className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-200">Master Password Required</h3>
              <p className="text-xs text-amber-200/80 mt-0.5 leading-relaxed">
                Before you can store or access files, you must create your Master Password. We cannot recover it if forgotten.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateMasterModal(true)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs sm:text-sm transition-colors shrink-0 shadow"
          >
            Create Master Password
          </button>
        </div>
      )}

      {/* Mode Switcher Bar (when inside Store or Access) */}
      {activeMode !== 'choose' && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-neutral-900/70 border border-neutral-800 rounded-2xl p-2.5 sm:p-3">
          <button
            type="button"
            onClick={() => setActiveMode('choose')}
            className="inline-flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Options</span>
          </button>

          <div className="grid grid-cols-2 gap-2 flex-1 sm:flex-initial sm:min-w-[320px] p-1 rounded-full bg-neutral-950 border border-neutral-800">
            <button
              type="button"
              onClick={() => handleSelectMode('store')}
              className={`relative flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                activeMode === 'store'
                  ? 'text-[#0a0a0a]'
                  : 'text-neutral-400 hover:text-[#f5f5f5]'
              }`}
            >
              {activeMode === 'store' && (
                <motion.span
                  layoutId="vaultModePill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#f5f5f5]"
                />
              )}
              <UploadCloud className="w-4 h-4 relative z-10" />
              <span className="relative z-10">Store Data</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode('access')}
              className={`relative flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                activeMode === 'access'
                  ? 'text-[#0a0a0a]'
                  : 'text-neutral-400 hover:text-[#f5f5f5]'
              }`}
            >
              {activeMode === 'access' && (
                <motion.span
                  layoutId="vaultModePill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#f5f5f5]"
                />
              )}
              <FolderLock className="w-4 h-4 relative z-10" />
              <span className="relative z-10">Access ({records.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* 1. CHOOSER SCREEN: Store or Access */}
      {activeMode === 'choose' && (
        <div className="space-y-6 py-2 sm:py-4">
          <MarqueeStrip
            inverted={false}
            speedSeconds={32}
            items={["CLIENT-SIDE ENCRYPTED", "ZERO-KNOWLEDGE VAULT", "AES-256-GCM", "IPFS + POLYGON", "ONLY YOU HOLD THE KEY"]}
          />
          <div className="text-center pt-2">
            <h2 className="font-display text-2xl sm:text-3xl uppercase text-white">What would you like to do?</h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1.5">
              Choose whether to encrypt and store new files or access your encrypted vault.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto">
            {/* Store Card */}
            <SpotlightCard
              onClick={() => handleSelectMode('store')}
              className="cursor-pointer text-left p-6 sm:p-8 rounded-3xl bg-[#0a0a0a] backdrop-blur-md border border-neutral-800 hover:border-white transition-colors"
            >
              <CornerCrosshair className="absolute top-4 right-4" />
              <div className="flex flex-col justify-between gap-8 h-full">
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#f5f5f5] text-[#0a0a0a] flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black uppercase tracking-tight text-[#f5f5f5] mb-2">Store Data</h3>
                    <p className="text-sm text-neutral-400 leading-relaxed">
                      Upload any file or snap a photo with your rear or front camera. Encrypted locally before leaving your device.
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#f5f5f5] group-hover:translate-x-1.5 transition-transform">
                  <span>Upload or Capture</span>
                  <span>→</span>
                </div>
              </div>
            </SpotlightCard>

            {/* Access Card */}
            <SpotlightCard
              inverted
              onClick={() => handleSelectMode('access')}
              className="cursor-pointer text-left p-6 sm:p-8 rounded-3xl bg-[#f5f5f5] text-[#0a0a0a] border border-neutral-300 hover:bg-white transition-colors"
            >
              <CornerCrosshair inverted className="absolute top-4 right-4" />
              <div className="flex flex-col justify-between gap-8 h-full">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-full bg-[#0a0a0a] text-[#f5f5f5] flex items-center justify-center group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300">
                      <FolderLock className="w-6 h-6" />
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#0a0a0a]/10 text-[#0a0a0a]">
                      {records.length} {records.length === 1 ? 'File' : 'Files'}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-black uppercase tracking-tight text-[#0a0a0a] mb-2">Access Vault</h3>
                    <p className="text-sm text-neutral-700 leading-relaxed">
                      View your encrypted files, unlock any item with your Master Password, and hide it again when done.
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0a0a0a] group-hover:translate-x-1.5 transition-transform">
                  <span>Open Encrypted Vault</span>
                  <span>→</span>
                </div>
              </div>
            </SpotlightCard>
          </div>
          <div className="max-w-4xl mx-auto pt-4 opacity-55">
            <NetworkMeshSVG />
          </div>
        </div>
      )}

      {/* 2. STORE DATA VIEW */}
      {activeMode === 'store' && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EDITORIAL_EASE }}
          className="max-w-2xl mx-auto bg-[#0a0a0a]/90 backdrop-blur-xl border border-neutral-800 rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neutral-400 mb-1">Encrypt &amp; Upload</p>
              <h2 className="font-display text-xl sm:text-2xl uppercase text-[#f5f5f5]">Store New Data</h2>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                Upload a file or capture an image. You will be asked for your Master Password when encrypting.
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#0a0a0a] bg-[#f5f5f5] font-semibold px-3 py-1 rounded-full shrink-0">
              Max {MAX_FILE_SIZE_MB}MB
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <label className={`relative flex-1 cursor-pointer bg-neutral-950 border-2 border-dashed rounded-2xl min-h-[12rem] sm:h-48 transition-all group overflow-hidden
                ${file ? 'border-[#f5f5f5] bg-neutral-950' : 'border-neutral-700 hover:border-[#f5f5f5]/70 hover:bg-neutral-900/60'}`}>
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
                    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-3 bg-neutral-900/95">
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
                        <span className="text-[10px] font-mono text-neutral-400">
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
                <div className="flex flex-col items-center justify-center h-full min-h-[12rem] p-4 space-y-2.5">
                  <div className="p-3 bg-neutral-900 border border-neutral-700 rounded-full group-hover:bg-[#f5f5f5] group-hover:text-[#0a0a0a] transition-colors">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div className="text-center">
                    <span className="text-sm font-semibold text-neutral-300 group-hover:text-white block">
                      Tap or Drop any file
                    </span>
                    <span className="text-[11px] text-neutral-500 mt-1 block">
                      Images, PDF, PPT, DOC, XLS, ZIP, etc.
                    </span>
                  </div>
                </div>
              )}
            </label>

            {/* Camera Button */}
            <button
              type="button"
              onClick={() => startCamera('environment')}
              className="w-full sm:w-32 py-4 sm:py-0 bg-neutral-950 border-2 border-neutral-700 border-dashed rounded-2xl hover:border-[#f5f5f5] hover:bg-neutral-900 transition-all flex sm:flex-col items-center justify-center gap-3 sm:gap-2 group shrink-0"
              title="Capture photo using rear or front camera"
            >
              <div className="p-2.5 bg-neutral-900 border border-neutral-700 rounded-full group-hover:bg-[#f5f5f5] group-hover:text-[#0a0a0a] transition-colors">
                <Camera className="w-5 h-5" />
              </div>
              <div className="text-left sm:text-center">
                <span className="text-xs font-semibold text-neutral-200 block">Camera</span>
                <span className="text-[10px] text-neutral-400 block">Rear / Front</span>
              </div>
            </button>
          </div>

          {fileError && (
            <div className="p-3 bg-red-900/30 border border-red-800/60 rounded-xl text-red-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{fileError}</span>
            </div>
          )}

          {rememberSessionPw && sessionPassword && (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-200">
              <span>Master Password remembered for this session.</span>
              <button
                type="button"
                onClick={() => handleRememberCheckboxChange(false)}
                className="text-emerald-300 hover:text-white underline underline-offset-2 font-medium"
              >
                Forget
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleClickEncryptAndMint}
            disabled={!file || uploadStatus !== VaultState.IDLE}
            className={`w-full py-4 rounded-full font-bold flex items-center justify-center space-x-2 transition-all transform active:scale-95
              ${!file
                ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed opacity-50'
                : 'bg-[#f5f5f5] hover:bg-white text-[#0a0a0a]'}`}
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
            <div className="p-3 bg-green-900/30 border border-green-800 rounded-xl text-green-400 text-sm text-center">
              Encryption Successful. IPFS CID generated.
            </div>
          )}
          {uploadStatus === VaultState.ERROR && (
            <div className="p-3 bg-red-900/30 border border-red-800 rounded-xl text-red-400 text-sm text-center flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4" /> {mainErrorMsg}
            </div>
          )}
        </motion.div>
      )}

      {/* 3. ACCESS VAULT VIEW */}
      {activeMode === 'access' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-neutral-800 pb-4">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
              <h2 className="text-lg sm:text-xl font-semibold text-white">Your Encrypted Vault</h2>
              <button
                type="button"
                onClick={() => loadRecords(true)}
                className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-full text-blue-400 transition-colors"
                title="Sync from Blockchain"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              {decryptedFiles.length > 0 && (
                <button
                  type="button"
                  onClick={handleHideAllFiles}
                  className="px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg flex items-center gap-1.5 bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-amber-500/30 transition-colors"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide All ({decryptedFiles.length})</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {rememberSessionPw && sessionPassword && (
                <button
                  type="button"
                  onClick={() => handleRememberCheckboxChange(false)}
                  className="text-xs text-emerald-400 hover:text-emerald-300 underline underline-offset-4"
                >
                  Session Password Active (Forget)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (confirm("Are you sure? This will remove all items from your local view for this user.\n\n(Cloud-pinned data can be re-synced)")) {
                    if (userKey) clearVault(userKey);
                    setDecryptedFiles([]);
                    setViewingFileId(null);
                    setRecords([]);
                    toast.info('Local vault view cleared.', 'Local Storage Cleared');
                  }
                }}
                className="text-xs text-red-500 hover:text-red-400 underline underline-offset-4 flex items-center transition-colors"
              >
                <RefreshCw className="w-3 h-3 mr-1" /> Delete Local Storage
              </button>
            </div>
          </div>

          {records.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed border-neutral-800 rounded-2xl bg-neutral-900/50 space-y-4">
              <ShieldCheck className="w-12 h-12 text-neutral-700 mx-auto" />
              <div>
                <p className="text-neutral-400 font-medium">Your vault is empty.</p>
                <p className="text-neutral-600 text-sm mt-1">Store your first file or camera photo to see it here.</p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectMode('store')}
                className="sv-btn-wipe px-6 py-3 rounded-full bg-[#f5f5f5] hover:bg-white text-[#0a0a0a] text-sm font-bold transition-colors"
              >
                Store Data Now
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {records.map(record => {
                const isDecrypted = decryptedFiles.find(d => d.id === record.id);
                const isDecrypting = decryptingId === record.id;
                const error = decryptionErrors[record.id];
                const isCloudOnly = !record.encryptedData;

                const resolvedFileName = isDecrypted?.fileName || record.metadata?.fileName;
                const resolvedMime = isDecrypted?.mimeType || record.metadata?.mimeType;
                const resolvedSize = isDecrypted?.fileSize || record.metadata?.fileSize;
                const category = getFileCategory(resolvedMime, resolvedFileName);
                const details = getCategoryDetails(category);
                const CategoryIcon = details.icon;

                return (
                  <div
                    key={record.id}
                    className={`group bg-[#0a0a0a]/90 border border-neutral-800 rounded-2xl overflow-hidden hover:border-[#f5f5f5]/60 transition-all duration-300 hover:-translate-y-1 flex flex-col ${isCloudOnly ? 'opacity-70' : ''}`}
                  >
                    {/* Visual Representation */}
                    <div
                      onClick={() => handleSelectRecordToView(record)}
                      className="h-52 bg-neutral-900 flex items-center justify-center relative overflow-hidden shrink-0 cursor-pointer"
                    >
                      {isDecrypted ? (
                        category === 'image' ? (
                          <div className="w-full h-full relative group/img">
                            <img src={isDecrypted.dataUrl} className="w-full h-full object-contain bg-neutral-950 p-2" alt={resolvedFileName || "Decrypted"} />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="px-3 py-1.5 bg-neutral-900/90 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-white/15">
                                <Maximize2 className="w-3.5 h-3.5" /> View Fullscreen
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className={`w-full h-full flex flex-col items-center justify-center p-6 ${details.bgColor} relative`}>
                            <div className={`p-4 rounded-2xl bg-neutral-900/80 border ${details.borderColor} shadow-2xl mb-3`}>
                              <CategoryIcon className={`w-12 h-12 ${details.color}`} />
                            </div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border ${details.badgeColor} mb-2`}>
                              {details.label}
                            </span>
                            <p className="text-sm font-semibold text-white truncate max-w-[200px] text-center" title={resolvedFileName}>
                              {resolvedFileName || 'Decrypted Document'}
                            </p>
                          </div>
                        )
                      ) : (
                        <>
                          <div className="absolute inset-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80')] bg-cover"></div>
                          <div className="flex flex-col items-center text-neutral-600 z-10">
                            {isDecrypting ? (
                              <div className="flex flex-col items-center">
                                <RefreshCw className="w-10 h-10 text-blue-500 animate-spin mb-3" />
                                <span className="text-xs text-blue-400 font-mono">Decrypting...</span>
                              </div>
                            ) : (
                              <>
                                <div className="p-3 bg-neutral-900 rounded-full mb-3 border border-neutral-700 shadow-xl group-hover:bg-[#f5f5f5] group-hover:text-[#0a0a0a] group-hover:scale-110 transition-all duration-300">
                                  <Lock className="w-8 h-8" />
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] uppercase tracking-[0.2em] font-mono text-neutral-400">Encrypted</span>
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
                        <div className="px-2 py-1 bg-black/60 backdrop-blur-md rounded border border-white/10 text-[10px] text-neutral-300 font-mono">
                          {record.timestamp ? new Date(record.timestamp).toLocaleDateString() : 'Unknown Date'}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteRecord(record.id);
                          }}
                          className="p-1 bg-black/60 hover:bg-red-600/90 text-neutral-400 hover:text-white rounded border border-white/10 backdrop-blur-md transition-colors shadow"
                          title="Delete file from private vault"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {resolvedSize && (
                        <div className="absolute top-3 left-3 px-2 py-0.5 bg-neutral-900/80 backdrop-blur-md rounded border border-white/10 text-[10px] text-neutral-300 font-mono">
                          {formatFileSize(resolvedSize)}
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-4 sm:p-5 flex flex-col flex-1">
                      <div className="space-y-2.5 mb-4 flex-1">
                        {resolvedFileName && (
                          <div>
                            <p className="text-[10px] uppercase text-neutral-500 font-bold tracking-wider">File Name</p>
                            <p className="text-xs font-semibold text-white truncate opacity-90 mt-0.5" title={resolvedFileName}>
                              {resolvedFileName}
                            </p>
                          </div>
                        )}
                        <div>
                          <p className="text-[10px] uppercase text-neutral-500 font-bold tracking-wider">Blockchain Ref (IPFS CID)</p>
                          <p className="text-xs font-mono text-neutral-300 truncate opacity-80 mt-0.5" title={record.ipfsCid}>{record.ipfsCid}</p>
                        </div>

                        {error && (
                          <div className="p-2 bg-red-900/20 border border-red-900/50 rounded text-red-400 text-xs flex items-center">
                            <AlertTriangle className="w-3 h-3 mr-2 shrink-0" />
                            {error}
                          </div>
                        )}
                      </div>

                      {!isDecrypted ? (
                        <button
                          type="button"
                          onClick={() => handleSelectRecordToView(record)}
                          disabled={isDecrypting}
                          className={`w-full py-2.5 text-sm font-bold rounded-full transition-all flex items-center justify-center space-x-2
                            ${isDecrypting
                              ? 'bg-neutral-800 text-neutral-500 cursor-wait'
                              : 'bg-[#f5f5f5] hover:bg-white text-[#0a0a0a]'}`}
                        >
                          {isDecrypting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}
                          <span>{isDecrypting ? 'Decrypting...' : 'View / Decrypt'}</span>
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingFileId(record.id)}
                            className="flex-1 py-2 bg-[#f5f5f5] hover:bg-white text-[#0a0a0a] text-xs font-bold rounded-full flex items-center justify-center gap-1.5 transition-all"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleHideDecryptedFile(record.id)}
                            className="flex-1 py-2 bg-neutral-700 hover:bg-amber-600/80 text-neutral-200 hover:text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hide</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: First-Time Create Master Password (closable, blocks store/access until created) */}
      {showCreateMasterModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden animate-viewer-in">
            <div className="p-5 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-full bg-[#f5f5f5] text-[#0a0a0a]">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base sm:text-lg uppercase text-[#f5f5f5]">Create Master Password</h3>
                  <p className="text-xs text-neutral-400">One-time setup for your new vault</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateMasterModal(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMasterPassword} className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-200/90 leading-relaxed">
                  <strong>No Password Recovery:</strong> We never store your Master Password and cannot access your files. If you forget it, there is <strong>no way to retrieve or access your data</strong>.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <label className="text-xs font-medium text-neutral-300">Master Password</label>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${newPwStrength.color} text-black font-bold`}>
                    {newPwStrength.label || 'REQUIRED'}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type={showNewMasterPw ? 'text' : 'password'}
                    required
                    value={newMasterPw}
                    onChange={(e) => setNewMasterPw(e.target.value)}
                    placeholder="Enter strong Master Password..."
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white outline-none focus:border-blue-500 font-mono"
                  />
                  <Lock className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
                  <button
                    type="button"
                    onClick={() => setShowNewMasterPw(p => !p)}
                    className="absolute right-3 top-3 text-neutral-500 hover:text-neutral-300"
                  >
                    {showNewMasterPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="h-1.5 w-full bg-neutral-800 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-300 ${newPwStrength.color}`} style={{ width: `${newPwStrength.score}%` }} />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-300">Confirm Master Password</label>
                <div className="relative">
                  <input
                    type={showNewMasterPw ? 'text' : 'password'}
                    required
                    value={confirmNewMasterPw}
                    onChange={(e) => setConfirmNewMasterPw(e.target.value)}
                    placeholder="Re-enter Master Password..."
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-blue-500 font-mono"
                  />
                  <Lock className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={createPwAck}
                  onChange={(e) => setCreatePwAck(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-neutral-600 bg-neutral-950 text-blue-500 focus:ring-blue-500 shrink-0"
                />
                <span className="text-xs text-neutral-300 leading-snug">
                  I understand that only I can access my data, and if I forget my Master Password, there is no way to recover my files.
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberOnCreate}
                  onChange={(e) => setRememberOnCreate(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-600 bg-neutral-950 text-blue-500 focus:ring-blue-500 shrink-0"
                />
                <span className="text-xs text-neutral-400">Remember Master Password for this session</span>
              </label>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateMasterModal(false)}
                  className="px-4 py-2.5 rounded-xl text-sm text-neutral-300 hover:bg-neutral-800 transition-colors"
                >
                  Later
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full text-sm font-semibold bg-[#f5f5f5] hover:bg-white text-[#0a0a0a] transition-colors"
                >
                  Save Master Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: On-Demand Master Password Prompt (Encrypt or Decrypt) */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden animate-viewer-in">
            <div className="p-5 border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-full bg-[#f5f5f5] text-[#0a0a0a]">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base sm:text-lg uppercase text-[#f5f5f5]">Enter Master Password</h3>
                  <p className="text-xs text-neutral-400">
                    {pendingAction.type === 'encrypt'
                      ? 'Required to encrypt and upload your file'
                      : 'Required to decrypt and view this file'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPasswordPrompt} className="p-5 space-y-4">
              {promptError && (
                <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{promptError}</span>
                </div>
              )}

              <div className="relative">
                <input
                  type={showPromptPassword ? 'text' : 'password'}
                  autoFocus
                  required
                  value={promptPassword}
                  onChange={(e) => setPromptPassword(e.target.value)}
                  placeholder="Enter your Master Password..."
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-xl py-3 pl-10 pr-10 text-sm text-white outline-none focus:border-blue-500 font-mono"
                />
                <Lock className="w-4 h-4 text-neutral-500 absolute left-3 top-3.5" />
                <button
                  type="button"
                  onClick={() => setShowPromptPassword(p => !p)}
                  className="absolute right-3 top-3.5 text-neutral-500 hover:text-neutral-300"
                >
                  {showPromptPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer p-3 rounded-xl bg-neutral-950/70 border border-neutral-800">
                <input
                  type="checkbox"
                  checked={rememberSessionPw}
                  onChange={(e) => handleRememberCheckboxChange(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-neutral-600 bg-neutral-950 text-blue-500 focus:ring-blue-500 shrink-0"
                />
                <div className="text-xs">
                  <span className="text-neutral-200 font-medium block">Remember Master Password for this session</span>
                  <span className="text-neutral-500">Cleared automatically when you log out.</span>
                </div>
              </label>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="px-4 py-2.5 rounded-xl text-sm text-neutral-300 hover:bg-neutral-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full text-sm font-semibold bg-[#f5f5f5] hover:bg-white text-[#0a0a0a] transition-colors"
                >
                  {pendingAction.type === 'encrypt' ? 'Encrypt & Mint' : 'Unlock & View'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Animated Big Viewer Modal (Single Selected File + Hide Option) */}
      {viewingDecrypted && viewingRecord && (
        <div
          onClick={() => setViewingFileId(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-viewer-in"
          >
            {/* Viewer Header */}
            <div className="p-3.5 sm:p-4 border-b border-neutral-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white truncate" title={viewingDecrypted.fileName}>
                  {viewingDecrypted.fileName}
                </h3>
                <p className="text-[11px] font-mono text-neutral-400">
                  {viewingDetails.label} {viewingDecrypted.fileSize ? `• ${formatFileSize(viewingDecrypted.fileSize)}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingFileId(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors shrink-0"
                aria-label="Close viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Viewer Content */}
            <div className="flex-1 bg-neutral-950 flex items-center justify-center p-3 sm:p-6 overflow-auto min-h-[260px]">
              {viewingCategory === 'image' ? (
                <img
                  src={viewingDecrypted.dataUrl}
                  alt={viewingDecrypted.fileName}
                  className="max-w-full max-h-[65vh] object-contain rounded-lg shadow-2xl"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center space-y-4 py-8">
                  <div className={`p-6 rounded-3xl ${viewingDetails.bgColor} border ${viewingDetails.borderColor} shadow-2xl`}>
                    <ViewingIcon className={`w-16 h-16 ${viewingDetails.color}`} />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-white">{viewingDecrypted.fileName}</p>
                    <p className="text-xs text-neutral-400 mt-1">Decrypted and verified in memory.</p>
                  </div>
                  {(viewingCategory === 'pdf' || viewingCategory === 'text') && (
                    <a
                      href={viewingDecrypted.dataUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-2 border border-neutral-700"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open in New Tab</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Viewer Footer Actions: Hide & Download */}
            <div className="p-3.5 sm:p-4 border-t border-neutral-800 bg-neutral-900/95 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleHideDecryptedFile(viewingRecord.id)}
                className="px-4 py-2.5 rounded-xl bg-amber-950/50 hover:bg-amber-900/70 border border-amber-500/40 text-amber-200 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
              >
                <EyeOff className="w-4 h-4" />
                <span>Hide & Lock</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setViewingFileId(null)}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm text-neutral-300 hover:bg-neutral-800 transition-colors"
                >
                  Close
                </button>
                <a
                  href={viewingDecrypted.dataUrl}
                  download={viewingDecrypted.fileName}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-lg shadow-blue-600/20"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Camera Modal (Rear default + Front/Rear Switch) */}
      {showCamera && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-neutral-900 border border-neutral-700 rounded-2xl overflow-hidden shadow-2xl max-w-lg w-full flex flex-col max-h-[92vh]">
            <div className="p-3.5 sm:p-4 border-b border-neutral-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-blue-500" />
                <h3 className="text-white font-semibold text-sm sm:text-base">Take Photo</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                  {facingMode === 'environment' ? 'Rear' : 'Front'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={switchCamera}
                  disabled={isSwitchingCamera}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium border border-neutral-700 transition-colors disabled:opacity-50"
                  title="Switch between Rear and Front camera"
                >
                  <SwitchCamera className={`w-4 h-4 text-blue-400 ${isSwitchingCamera ? 'animate-spin' : ''}`} />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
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

            <div className="p-4 flex items-center justify-center gap-6 bg-neutral-800/60">
              <button
                type="button"
                onClick={switchCamera}
                disabled={isSwitchingCamera}
                className="p-3 rounded-full bg-neutral-700/80 hover:bg-neutral-600 text-white transition-all active:scale-95"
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
                className="p-3 rounded-full bg-neutral-700/80 hover:bg-neutral-600 text-neutral-200 transition-all active:scale-95"
                title="Cancel"
                aria-label="Cancel camera"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes viewer-in {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .animate-viewer-in {
          animation: viewer-in 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
};
