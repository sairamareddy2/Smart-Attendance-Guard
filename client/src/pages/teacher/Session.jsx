import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { connectSocket, disconnectSocket } from '../../utils/socket';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  HiOutlineQrcode, HiOutlineUserGroup, HiOutlineCheck,
  HiOutlineX, HiOutlinePlus, HiOutlineSearch, HiOutlineCheckCircle,
  HiOutlineExclamation
} from 'react-icons/hi';

const TeacherSession = () => {
  const { timetableId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [timetable, setTimetable] = useState(null);
  const [students, setStudents] = useState([]);
  const [scannedStudents, setScannedStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [proxyAttempts, setProxyAttempts] = useState({});
  const [qrData, setQrData] = useState(null);
  const [countdown, setCountdown] = useState(7);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [eventSearch, setEventSearch] = useState('');
  const [eventReason, setEventReason] = useState('');
  const [sessionActive, setSessionActive] = useState(false);

  // Start session
  const startSession = useCallback(async () => {
    try {
      setLoading(true);
      
      // Get GPS coordinates
      let latitude = null;
      let longitude = null;
      
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      } catch (gpsError) {
        console.warn('GPS failed:', gpsError);
        toast.error('Could not get GPS location. Anti-proxy features might be limited.');
      }

      const res = await api.post('/teacher/session/start', { timetableId, latitude, longitude });
      console.log('Session Start Response:', res.data);
      const sess = res.data.session;
      
      if (!sess || !sess.id) {
        throw new Error('Failed to create session: No session ID returned');
      }
      
      setSession(sess);

      // Fetch full session data
      const fullRes = await api.get(`/teacher/session/${sess.id}`);
      console.log('Full Session Data:', fullRes.data);
      
      if (!fullRes.data || !fullRes.data.session) {
        throw new Error('Failed to fetch session details');
      }

      setTimetable(fullRes.data.session?.timetable || fullRes.data.session?.timetable_id);
      setStudents(fullRes.data.students || []);
      setScannedStudents(fullRes.data.session?.scannedStudents || []);
      
      const sessData = fullRes.data.session || {};
      if (sessData.status === 'completed') {
        setSessionActive(false);
      } else if (sessData.status === 'active') {
        setSessionActive(true);
      }

      // Initialize attendance map
      const map = {};
      const studentsList = fullRes.data.students || [];
      studentsList.forEach(s => { 
        map[s.id] = { checked: false, status: 'absent' }; 
      });
      
      (fullRes.data.session?.scannedStudents || []).forEach(s => {
        const sid = s.student_id || s.studentId || (s.student && s.student.id) || s.student;
        if (sid) map[sid] = { checked: true, status: 'present' };
      });
      
      (fullRes.data.attendanceRecords || []).forEach(r => {
        map[r.student_id] = { 
          checked: r.status === 'present' || r.status === 'event', 
          status: r.status, 
          eventReason: r.eventReason 
        };
      });
      setAttendanceMap(map);

      // Connect socket
      const socket = connectSocket();
      
      // Clean up previous event listeners (prevents duplication during React Strict Mode)
      socket.off('qr-update');
      socket.off('student-scanned');

      socket.emit('join-session', { sessionId: sess.id, role: 'teacher' });

      socket.on('qr-update', (data) => {
        setQrData(data);
        setCountdown(7);
        setSessionActive(true);
      });

      socket.on('student-scanned', (data) => {
        setScannedStudents(prev => {
          if (prev.find(s => s.studentId === data.studentId)) return prev;
          return [...prev, data];
        });
        setAttendanceMap(prev => ({
          ...prev,
          [data.studentId]: { checked: true, status: 'present', distance: data.distance },
        }));
        toast.success(`${data.name} (${data.rollNo}) scanned! (${data.distance}m)`, { duration: 2000 });
      });

      socket.on('proxy-attempt', (data) => {
        setProxyAttempts(prev => ({
          ...prev,
          [data.studentId]: data.distance
        }));
        toast.error(`PROXY ATTEMPT: ${data.name} (${data.rollNo}) is ${data.distance}m away!`, {
          duration: 6000,
          icon: '🚨',
          style: {
            border: '2px solid #ef4444',
            padding: '16px',
            color: '#fff',
            background: '#1e293b',
          },
        });
      });

      setLoading(false);
    } catch (error) {
      console.error('Start Session Full Error:', error);
      const msg = error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to start session';
      toast.error(msg);
      setLoading(false);
    }
  }, [timetableId]);

  useEffect(() => {
    startSession();
    return () => disconnectSocket();
  }, [startSession]);

  // Countdown timer
  useEffect(() => {
    if (!sessionActive) return;
    const timer = setInterval(() => {
      setCountdown(prev => (prev <= 1 ? 7 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionActive]);

  const toggleStudent = (studentId) => {
    setAttendanceMap(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        checked: !prev[studentId]?.checked,
        status: !prev[studentId]?.checked ? 'present' : 'absent',
        manualOverride: true,
      },
    }));
  };

  const selectAll = () => {
    const newMap = {};
    students.forEach(s => {
      newMap[s.id] = { ...attendanceMap[s.id], checked: true, status: attendanceMap[s.id]?.status === 'event' ? 'event' : 'present', manualOverride: true };
    });
    setAttendanceMap(newMap);
  };

  const deselectAll = () => {
    const newMap = {};
    students.forEach(s => {
      newMap[s.id] = { ...attendanceMap[s.id], checked: false, status: 'absent', manualOverride: true };
    });
    setAttendanceMap(newMap);
  };

  const markAsEvent = (studentId) => {
    setAttendanceMap(prev => ({
      ...prev,
      [studentId]: { checked: true, status: 'event', eventReason: eventReason || 'College Event', manualOverride: true },
    }));
  };

  const submitAttendance = async () => {
    setSubmitting(true);
    try {
      const attendanceData = students.map(s => ({
        studentId: s.id,
        status: attendanceMap[s.id]?.checked
          ? (attendanceMap[s.id]?.status || 'present')
          : 'absent',
        eventReason: attendanceMap[s.id]?.eventReason || null,
        manualOverride: attendanceMap[s.id]?.manualOverride || false,
      }));

      await api.post(`/teacher/session/${session.id}/submit`, { attendanceData });

      const socket = connectSocket();
      socket.emit('stop-session', { sessionId: session.id });
      disconnectSocket();

      toast.success('Attendance saved successfully!');
      navigate('/teacher/dashboard');
    } catch (error) {
      toast.error('Failed to submit attendance');
    } finally {
      setSubmitting(false);
    }
  };

  const checkedCount = Object.values(attendanceMap).filter(v => v.checked).length;
  const scannedCount = scannedStudents.length;

  // Circumference for countdown ring
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const progress = ((7 - countdown) / 7) * circumference;

  // Filtered students for event modal
  const filteredForEvent = students.filter(s =>
    !attendanceMap[s.id]?.checked &&
    (s.name.toLowerCase().includes(eventSearch.toLowerCase()) ||
     s.rollNo?.toLowerCase().includes(eventSearch.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Live Attendance</h1>
          <p className="text-dark-400 mt-1">
            {timetable?.subject} • {timetable?.branch} • {timetable?.room}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 bg-red-500/20 text-red-400 px-4 py-2 rounded-xl text-sm font-semibold">
            <span className="w-2 h-2 bg-red-500 rounded-full live-pulse" />
            LIVE SESSION
          </span>
        </div>
      </div>

      {/* Main Content - Split Screen */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: QR Code */}
        <div className="glass-card p-8 flex flex-col items-center">
          <h2 className="section-title flex items-center gap-2 mb-6">
            <HiOutlineQrcode className="w-5 h-5 text-primary-400" />
            {session?.status === 'completed' ? 'Session History' : 'QR Code'}
          </h2>

          {session?.status === 'completed' ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-dark-800/30 rounded-2xl border border-dark-700/50 w-full">
              <HiOutlineCheckCircle className="w-16 h-16 text-emerald-500/50 mb-4" />
              <p className="text-white font-semibold mb-1">Attendance Recorded</p>
              <p className="text-dark-400 text-xs mb-6">This session was completed earlier today. You can still modify individual attendance until 5:40 PM.</p>
              <div className="w-full h-px bg-dark-700/50 mb-6" />
              <div className="grid grid-cols-2 gap-4 w-full">
                <div className="bg-emerald-500/10 p-3 rounded-xl">
                   <p className="text-xl font-bold text-emerald-400">{checkedCount}</p>
                   <p className="text-[10px] text-dark-400 uppercase tracking-wider">Present</p>
                </div>
                <div className="bg-red-500/10 p-3 rounded-xl">
                   <p className="text-xl font-bold text-red-400">{students.length - checkedCount}</p>
                   <p className="text-[10px] text-dark-400 uppercase tracking-wider">Absent</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* QR with countdown */}
              <div className="relative mb-6">
                <div className="qr-container">
                  <div className="relative bg-white p-4 rounded-2xl shadow-2xl">
                    {qrData ? (
                      <QRCodeSVG
                        value={JSON.stringify({
                          sessionId: session?.id,
                          token: qrData.token,
                        })}
                        size={240}
                        level="M"
                        includeMargin={false}
                      />
                    ) : (
                      <div className="w-[240px] h-[240px] flex items-center justify-center bg-gray-100 rounded-lg">
                        <p className="text-gray-400 text-sm">Generating...</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Countdown ring */}
                <div className="mt-4 flex flex-col items-center">
                  <div className="relative w-24 h-24">
                    <svg className="countdown-ring w-24 h-24" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r={radius} stroke="#1e293b" strokeWidth="6" fill="transparent" />
                      <circle
                        cx="50" cy="50" r={radius}
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference - progress}
                        className="transition-all duration-1000 ease-linear"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl font-bold text-primary-400">{countdown}</span>
                    </div>
                  </div>
                  <p className="text-dark-400 text-sm mt-2">Refreshes in {countdown}s</p>
                </div>
              </div>
            </>
          )}

          {/* Scan stats */}
          <div className="w-full grid grid-cols-2 gap-4 mt-4">
            <div className="bg-dark-700/50 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-emerald-400">{scannedCount}</p>
              <p className="text-xs text-dark-400 mt-1">Scanned</p>
            </div>
            <div className="bg-dark-700/50 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-primary-400">{students.length}</p>
              <p className="text-xs text-dark-400 mt-1">Total Students</p>
            </div>
          </div>
        </div>

        {/* RIGHT: Student List */}
        <div className="glass-card p-6 flex flex-col max-h-[calc(100vh-200px)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title flex items-center gap-2">
              <HiOutlineUserGroup className="w-5 h-5 text-primary-400" />
              Students ({checkedCount}/{students.length})
            </h2>
            <div className="flex gap-2">
              <button onClick={selectAll} className="text-xs bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-lg hover:bg-emerald-500/30 transition-colors">
                Select All
              </button>
              <button onClick={deselectAll} className="text-xs bg-dark-600 text-dark-300 px-3 py-1.5 rounded-lg hover:bg-dark-500 transition-colors">
                Deselect All
              </button>
            </div>
          </div>

          {/* Student list */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {students.map((student) => {
              const isScanned = scannedStudents.some(s => {
                const scannedId = s.studentId || s.student?.id || s.student;
                return String(scannedId) === String(student.id);
              });
              const isChecked = attendanceMap[student.id]?.checked || false;
              const isEvent = attendanceMap[student.id]?.status === 'event';

              return (
                  <div
                    key={student.id}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all duration-200 ${
                      isEvent ? 'bg-amber-500/10 border-amber-500/30' :
                      isChecked ? 'bg-emerald-500/10 border-emerald-500/30' :
                      isScanned ? 'bg-primary-500/10 border-primary-500/30' :
                      'bg-dark-800/50 border-dark-700/50 hover:border-dark-600'
                    } ${isScanned && !isChecked ? 'animate-slide-in' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleStudent(student.id)}
                      className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${
                        isChecked
                          ? 'bg-emerald-500 border-emerald-500'
                          : 'border-dark-500 hover:border-primary-400'
                      }`}
                    >
                      {isChecked && <HiOutlineCheck className="w-4 h-4 text-white" />}
                    </button>
                    <div>
                      <p className="text-sm font-medium text-white">{student.name}</p>
                      <p className="text-xs text-dark-400 font-mono">{student.rollNo}</p>
                      {proxyAttempts[student.id] && !attendanceMap[student.id]?.checked && (
                        <div className="flex items-center gap-1 text-[10px] text-red-400 font-bold mt-1 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 w-fit">
                          <HiOutlineExclamation className="w-3 h-3" />
                          PROXY ATTEMPT ({proxyAttempts[student.id]}m)
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-2">
                      {isScanned && (
                        <span className="text-[10px] bg-primary-500/20 text-primary-400 px-2 py-0.5 rounded-full font-bold">
                          SCANNED
                        </span>
                      )}
                      {isEvent && (
                        <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-bold">
                          EVENT
                        </span>
                      )}
                    </div>
                    {isScanned && (
                      <p className={`text-[10px] font-mono ${
                        (scannedStudents?.find(s => (s.studentId || s.student?.id || s.student) == student.id)?.distance > 30) 
                          ? 'text-amber-400' 
                          : 'text-primary-400'
                      }`}>
                        Dist: {scannedStudents?.find(s => (s.studentId || s.student?.id || s.student) == student.id)?.distance || 0}m
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="mt-4 pt-4 border-t border-dark-700/50 space-y-3">
            <button
              onClick={() => setShowEventModal(true)}
              className="btn-secondary w-full flex items-center justify-center gap-2 text-sm"
            >
              <HiOutlinePlus className="w-4 h-4" />
              Add Event Students
            </button>
            <button
              onClick={submitAttendance}
              disabled={submitting}
              className="btn-success w-full flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <HiOutlineCheck className="w-5 h-5" />
                  {session?.status === 'completed' ? 'Update Attendance' : `Submit Attendance (${checkedCount}/${students.length})`}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Event Students Modal */}
      {showEventModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-md max-h-[80vh] flex flex-col animate-bounce-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Add Event Students</h3>
              <button onClick={() => setShowEventModal(false)} className="text-dark-400 hover:text-white">
                <HiOutlineX className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-dark-300 mb-2">Event Reason</label>
              <input
                type="text"
                value={eventReason}
                onChange={(e) => setEventReason(e.target.value)}
                className="input-field text-sm"
                placeholder="e.g., College Hackathon, Sports Event"
              />
            </div>

            <div className="relative mb-3">
              <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                className="input-field pl-10 text-sm"
                placeholder="Search by name or roll no..."
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 mb-4">
              {filteredForEvent.map(student => (
                  <div key={student.id} className="flex items-center justify-between p-3 bg-dark-800/50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-white">{student.name}</p>
                    <p className="text-xs text-dark-400">{student.rollNo}</p>
                  </div>
                  <button
                    onClick={() => { markAsEvent(student.id); toast.success(`${student.name} marked for event`); }}
                    className="text-xs bg-amber-500/20 text-amber-400 px-3 py-1.5 rounded-lg hover:bg-amber-500/30 transition-colors"
                  >
                    + Add
                  </button>
                </div>
              ))}
              {filteredForEvent.length === 0 && (
                <p className="text-center text-dark-400 text-sm py-4">No unmarked students found</p>
              )}
            </div>

            <button onClick={() => setShowEventModal(false)} className="btn-primary w-full">Done</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherSession;
