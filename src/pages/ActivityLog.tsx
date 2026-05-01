import { useEffect, useState } from "react";
import { activityLogApi, type ActivityLogItem } from "../services/api/activityLog";

const ActivityLog = () => {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadLogs = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await activityLogApi.getRecent(100);
        setLogs(data || []);
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
  }, []);

  return (
    <div style={{ padding: "16px" }}>
      <h2>Activity Logs</h2>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {!loading && !error && (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ border: "1px solid #ccc", padding: "8px", textAlign: "left" }}>User</th>
              <th style={{ border: "1px solid #ccc", padding: "8px", textAlign: "left" }}>Action</th>
              <th style={{ border: "1px solid #ccc", padding: "8px", textAlign: "left" }}>Entity</th>
              <th style={{ border: "1px solid #ccc", padding: "8px", textAlign: "left" }}>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td style={{ border: "1px solid #ccc", padding: "8px" }}>{log.user}</td>
                <td style={{ border: "1px solid #ccc", padding: "8px" }}>{log.action}</td>
                <td style={{ border: "1px solid #ccc", padding: "8px" }}>{log.entity}</td>
                <td style={{ border: "1px solid #ccc", padding: "8px" }}>{log.timestamp}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td style={{ border: "1px solid #ccc", padding: "8px" }} colSpan={4}>
                  No activity logs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ActivityLog;

