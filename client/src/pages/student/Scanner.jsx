import { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode';
import { connectSocket, disconnectSocket } from '../../utils/socket';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiOutlineQrcode, HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineRefresh, HiOutlineFingerPrint } from 'react-icons/hi';
import { startAuthentication } from '@simplewebauthn/browser';

const StudentScanner = () => {
  const [scanResult, setScanResult] = useState(null); // { success, message, status }
  const [scanning, setScanning] = useState(false);
  const [waitingForSubmit, setWaitingForSubmit] = useState(false);
  const [attendanceConfirmed, setAttendanceConfirmed] = useState(null); // true/false/null
  const scannerRef = useRef(null);
  const html5ScannerRef = useRef(null);

  const startScanner = () => {
    setScanResult(null);
    setAttendanceConfirmed(null);
    setWaitingForSubmit(false);
    setScanning(true);

    setTimeout(() => {
      if (html5ScannerRef.current) {
        html5ScannerRef.current.clear();
      }

      const scanner = new Html5QrcodeScanner(
        'qr-reader',
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
          rememberLastUsedCamera: true,
        },
        false
      );

      scanner.render(
        (decodedText) => handleScan(decodedText, scanner),
        (error) => { /* Ignore scan errors */ }
      );

      html5ScannerRef.current = scanner;
    }, 100);
  };

  const handleScan = async (decodedText, scanner) => {
    try {
      // Stop scanning immediately
      scanner.clear();
      setScanning(false);

      let data;
      try {
        data = JSON.parse(decodedText);
      } catch {
        setScanResult({ success: false, message: 'Invalid QR code format' });
        return;
      }

      if (!data.sessionId || !data.token) {
        setScanResult({ success: false, message: 'Invalid QR code. Please scan the correct attendance QR.' });
        return;
      }

      // Get GPS coordinates
      let latitude = null;
      let longitude = null;
      
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { 
            timeout: 10000,
            enableHighAccuracy: true
          });
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      } catch (gpsError) {
        console.warn('GPS failed:', gpsError);
        setScanResult({ 
          success: false, 
          message: 'Location required! Please enable GPS and try again.' 
        });
        return;
      }

      // Send scan to server
      const res = await api.post('/student/scan', {
        sessionId: data.sessionId,
        token: data.token,
        latitude,
        longitude
      });

      if (res.data.success) {
        // BIOMETRIC VERIFICATION (SKIPPED FOR NOW AS REQUESTED)
        /*
        setScanResult({ success: true, message: 'QR Verified. Please confirm identity...', status: 'biometric' });
        
        try {
          const user = JSON.parse(localStorage.getItem('user'));
          const authOptionsRes = await api.get(`/webauthn/auth-options?username=${user.username}`);
          const authOptions = authOptionsRes.data;

          const asseResp = await startAuthentication({ optionsJSON: authOptions });

          const verifyRes = await api.post('/webauthn/auth-verify', {
            body: asseResp,
            username: user.username
          });

          if (!verifyRes.data.verified) {
            throw new Error('Biometric verification failed');
          }
        } catch (authError) {
          console.error(authError);
          setScanResult({ 
            success: false, 
            message: authError.name === 'NotAllowedError' 
              ? 'Identity verification cancelled.' 
              : 'Identity verification failed. Proxy attendance detected.' 
          });
          return;
        }
        */

        setScanResult({
          success: true,
          message: res.data.message,
          alreadyScanned: res.data.alreadyScanned,
          distance: res.data.distance,
        });

        // Connect socket to listen for attendance submission
        setWaitingForSubmit(true);
        const socket = connectSocket();
        socket.emit('join-student-session', {
          sessionId: data.sessionId,
          studentId: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).id : null,
        });

        socket.on('attendance-submitted', (submitData) => {
          const user = JSON.parse(localStorage.getItem('user'));
          const myAttendance = submitData.attendanceData.find(a => a.studentId === user.id);
          if (myAttendance && (myAttendance.status === 'present' || myAttendance.status === 'event')) {
            setAttendanceConfirmed(true);
            toast.success('Your attendance has been confirmed! ✅');
          } else {
            setAttendanceConfirmed(false);
            toast.error('Your attendance was not marked by the teacher.');
          }
          setWaitingForSubmit(false);
          disconnectSocket();
        });

        socket.on('session-stopped', () => {
          if (attendanceConfirmed === null) {
            setAttendanceConfirmed(false);
            setWaitingForSubmit(false);
          }
          disconnectSocket();
        });
      }
    } catch (error) {
      console.error('Scan Error:', error);
      setScanResult({
        success: false,
        message: error.response?.data?.message || 'Scan failed. Please try again.',
        distance: error.response?.data?.distance || null
      });
    }
  };

  useEffect(() => {
    return () => {
      if (html5ScannerRef.current) {
        try { html5ScannerRef.current.clear(); } catch {}
      }
      disconnectSocket();
    };
  }, []);

  return (
    <div className="animate-fade-in max-w-lg mx-auto">
      <div className="text-center mb-8">
        <h1 className="page-title">QR Scanner</h1>
        <p className="text-dark-400 mt-1">Scan the QR code shown by your teacher</p>
      </div>

      {/* Scanner Area */}
      {!scanResult && !scanning && (
        <div className="glass-card p-8 text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
            <HiOutlineQrcode className="w-12 h-12 text-emerald-400" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Ready to Scan</h2>
          <p className="text-dark-400 text-sm mb-6">
            Make sure your teacher has started the attendance session and the QR code is visible.
          </p>
          <button onClick={startScanner} className="btn-primary inline-flex items-center gap-2">
            <HiOutlineQrcode className="w-5 h-5" />
            Open Scanner
          </button>
        </div>
      )}

      {/* Active Scanner */}
      {scanning && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full live-pulse" />
              Camera Active
            </h2>
            <button
              onClick={() => {
                if (html5ScannerRef.current) try { html5ScannerRef.current.clear(); } catch {}
                setScanning(false);
              }}
              className="text-xs text-dark-400 hover:text-red-400 transition-colors"
            >
              Cancel
            </button>
          </div>
          <div id="qr-reader" ref={scannerRef} className="rounded-xl overflow-hidden" />
          <p className="text-center text-dark-400 text-sm mt-4">
            Point your camera at the QR code on the teacher's screen
          </p>
        </div>
      )}

      {/* Scan Result */}
      {scanResult && (
        <div className={`glass-card p-8 text-center animate-bounce-in ${
          scanResult.success ? 'border-emerald-500/30' : 'border-red-500/30'
        }`}>
          {scanResult.success ? (
            <>
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <HiOutlineCheckCircle className="w-12 h-12 text-emerald-400" />
              </div>
              <h2 className="text-xl font-bold text-emerald-400 mb-2">Scan Successful!</h2>
              <p className="text-dark-300 text-sm mb-2">{scanResult.message}</p>
              {scanResult.distance !== null && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20 mb-4">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-xs font-medium text-emerald-400">Distance: {scanResult.distance}m (Within range)</span>
                </div>
              )}

              {/* Waiting for teacher */}
              {waitingForSubmit && (
                <div className="mt-6 p-4 bg-dark-700/50 rounded-xl">
                  <div className="flex items-center justify-center gap-3 mb-2">
                    <div className="w-5 h-5 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm text-primary-400 font-medium">Waiting for teacher to submit...</p>
                  </div>
                  <p className="text-xs text-dark-400">Your scan has been recorded. The teacher will confirm your attendance.</p>
                </div>
              )}

              {/* Attendance confirmed */}
              {attendanceConfirmed === true && (
                <div className="mt-6 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <HiOutlineCheckCircle className="w-6 h-6 text-emerald-400" />
                    <p className="text-emerald-400 font-semibold">Attendance Confirmed!</p>
                  </div>
                  <p className="text-xs text-dark-300">Your attendance has been marked as present.</p>
                </div>
              )}

              {/* Attendance not confirmed */}
              {attendanceConfirmed === false && (
                <div className="mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <HiOutlineXCircle className="w-6 h-6 text-red-400" />
                    <p className="text-red-400 font-semibold">Attendance Not Marked</p>
                  </div>
                  <p className="text-xs text-dark-300">Contact your teacher for assistance.</p>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
                <HiOutlineXCircle className="w-12 h-12 text-red-400" />
              </div>
              <h2 className="text-xl font-bold text-red-400 mb-2">Scan Failed</h2>
              <p className="text-dark-300 text-sm mb-4">{scanResult.message}</p>
              {scanResult.distance !== null && (
                <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 mb-2">
                  <p className="text-xs font-semibold text-red-400 mb-1">GEODATA REJECTED</p>
                  <p className="text-xs text-dark-400">Detected Distance: <span className="text-red-400 font-bold">{scanResult.distance}m</span></p>
                  <p className="text-[10px] text-dark-500 mt-1">Maximum allowed distance is 50 meters.</p>
                </div>
              )}
            </>
          )}

          {/* Retry button */}
          {!waitingForSubmit && (
            <button
              onClick={startScanner}
              className="btn-secondary inline-flex items-center gap-2 mt-6"
            >
              <HiOutlineRefresh className="w-4 h-4" />
              Scan Again
            </button>
          )}
        </div>
      )}

      {/* Tips */}
      <div className="mt-8 glass-card p-5">
        <h3 className="text-sm font-semibold text-dark-200 mb-3">📱 Tips</h3>
        <ul className="space-y-2 text-xs text-dark-400">
          <li>• Allow camera permissions when prompted</li>
          <li>• Hold your phone steady while scanning</li>
          <li>• The QR code refreshes every 7 seconds — scan quickly!</li>
          <li>• If scan fails, wait for the next QR code and try again</li>
        </ul>
      </div>
    </div>
  );
};

export default StudentScanner;
