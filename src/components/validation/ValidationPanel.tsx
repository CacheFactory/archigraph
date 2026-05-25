import { useMemo } from 'react';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { useDocumentStore, useProfileStore, useSelectionStore } from '../../stores';
import { validateDocument, countBySeverity } from '../../lib/validation/validator';
import { evaluateRules, countViolationsBySeverity } from '../../lib/rules/engine';

export function ValidationPanel() {
  const document = useDocumentStore((state) => state.document);
  const profile = useProfileStore((state) => state.profile);
  const selectNode = useSelectionStore((state) => state.selectNode);

  const validationResults = useMemo(() => {
    if (!document) return { errors: [], violations: [] };

    const errors = validateDocument(document.nodes, document.edges, profile);
    const violations = evaluateRules(
      document.nodes,
      document.edges,
      document.rules || []
    );

    return { errors, violations };
  }, [document, profile]);

  if (!document) {
    return null;
  }

  const { errors, violations } = validationResults;
  const errorCounts = countBySeverity(errors);
  const violationCounts = countViolationsBySeverity(violations);

  const totalErrors = errorCounts.errors + violationCounts.errors;
  const totalWarnings = errorCounts.warnings + violationCounts.warnings;
  const totalInfo = violationCounts.info;

  if (totalErrors === 0 && totalWarnings === 0 && totalInfo === 0) {
    return (
      <div className="p-4 bg-green-900/20 border border-green-800 rounded">
        <div className="flex items-center gap-2 text-green-400">
          <Info className="w-4 h-4" />
          <span className="text-sm">All validations passed</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex gap-4 text-sm">
        {totalErrors > 0 && (
          <div className="flex items-center gap-1 text-red-400">
            <AlertCircle className="w-4 h-4" />
            <span>{totalErrors} errors</span>
          </div>
        )}
        {totalWarnings > 0 && (
          <div className="flex items-center gap-1 text-yellow-400">
            <AlertTriangle className="w-4 h-4" />
            <span>{totalWarnings} warnings</span>
          </div>
        )}
        {totalInfo > 0 && (
          <div className="flex items-center gap-1 text-blue-400">
            <Info className="w-4 h-4" />
            <span>{totalInfo} info</span>
          </div>
        )}
      </div>

      {/* Errors list */}
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {errors
          .filter((e) => e.severity === 'error')
          .map((error, i) => (
            <div
              key={`error-${i}`}
              className="p-2 bg-red-900/20 border border-red-800 rounded cursor-pointer hover:bg-red-900/30"
              onClick={() => {
                if (error.entityType === 'node') {
                  selectNode(error.entityId);
                }
              }}
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-red-300">{error.message}</p>
                  <p className="text-xs text-red-500">
                    {error.entityType}: {error.entityId}
                    {error.field && ` (${error.field})`}
                  </p>
                </div>
              </div>
            </div>
          ))}

        {violations
          .filter((v) => v.severity === 'error')
          .map((violation, i) => (
            <div
              key={`violation-error-${i}`}
              className="p-2 bg-red-900/20 border border-red-800 rounded cursor-pointer hover:bg-red-900/30"
              onClick={() => {
                if (violation.entityType === 'node') {
                  selectNode(violation.entityId);
                }
              }}
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-red-300">{violation.message}</p>
                  <p className="text-xs text-red-500">
                    Rule: {violation.ruleId} | {violation.entityType}: {violation.entityId}
                  </p>
                </div>
              </div>
            </div>
          ))}

        {/* Warnings */}
        {errors
          .filter((e) => e.severity === 'warning')
          .map((error, i) => (
            <div
              key={`warning-${i}`}
              className="p-2 bg-yellow-900/20 border border-yellow-800 rounded cursor-pointer hover:bg-yellow-900/30"
              onClick={() => {
                if (error.entityType === 'node') {
                  selectNode(error.entityId);
                }
              }}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-yellow-300">{error.message}</p>
                  <p className="text-xs text-yellow-500">
                    {error.entityType}: {error.entityId}
                    {error.field && ` (${error.field})`}
                  </p>
                </div>
              </div>
            </div>
          ))}

        {violations
          .filter((v) => v.severity === 'warning')
          .map((violation, i) => (
            <div
              key={`violation-warning-${i}`}
              className="p-2 bg-yellow-900/20 border border-yellow-800 rounded cursor-pointer hover:bg-yellow-900/30"
              onClick={() => {
                if (violation.entityType === 'node') {
                  selectNode(violation.entityId);
                }
              }}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-yellow-300">{violation.message}</p>
                  <p className="text-xs text-yellow-500">
                    Rule: {violation.ruleId} | {violation.entityType}: {violation.entityId}
                  </p>
                </div>
              </div>
            </div>
          ))}

        {/* Info */}
        {violations
          .filter((v) => v.severity === 'info')
          .map((violation, i) => (
            <div
              key={`violation-info-${i}`}
              className="p-2 bg-blue-900/20 border border-blue-800 rounded cursor-pointer hover:bg-blue-900/30"
              onClick={() => {
                if (violation.entityType === 'node') {
                  selectNode(violation.entityId);
                }
              }}
            >
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-blue-300">{violation.message}</p>
                  <p className="text-xs text-blue-500">
                    Rule: {violation.ruleId} | {violation.entityType}: {violation.entityId}
                  </p>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
