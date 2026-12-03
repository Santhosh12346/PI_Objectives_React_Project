import Modal from "./Modal.jsx";
import StatusBadge from "./StatusBadge.jsx";
import HistoryPanel from "./HistoryPanel.jsx";

export default function DetailDialog({ objective, canWrite, onClose, onUpdate }) {
  return (
    <Modal open={Boolean(objective)} onClose={onClose}>
      {objective && (
        <>
          <h2>{objective.id} - {objective.title}</h2>
          <div className="detail-status">
            <div className="detail-stat">
              <span className="detail-label">Status</span>
              <StatusBadge status={objective.status} />
            </div>
            <div className="detail-stat">
              <span className="detail-label">Progress</span>
              <strong>{objective.progress}%</strong>
            </div>
            <div className="detail-stat">
              <span className="detail-label">Confidence</span>
              <strong>{objective.confidence}</strong>
            </div>
            <div className="detail-stat">
              <span className="detail-label">Target</span>
              <strong>{objective.target}</strong>
            </div>
          </div>
          <div className="detail-box detail-update">
            <strong>Status Update / Accomplishments</strong><br />
            {objective.update || "No update recorded."}
          </div>
          <div className="detail-box detail-risk">
            <strong>Risks / Blockers</strong><br />
            {objective.risk || "No blockers reported."}
          </div>
          <div className="detail-box detail-next">
            <strong>Next Steps</strong><br />
            {objective.next || "No next steps recorded."}
          </div>
          <HistoryPanel objectiveKey={objective.key} current={objective} />
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={onClose}>Close</button>
            {canWrite && (
              <button type="button" className="primary" onClick={() => onUpdate(objective)}>Update Status</button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
