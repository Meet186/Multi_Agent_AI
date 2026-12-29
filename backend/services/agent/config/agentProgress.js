const progressById = new Map();
const progressIdPattern = /^[A-Za-z0-9_-]{1,100}$/;
const progressTtlMs = 30 * 60 * 1000;

const isValidProgressId = (progressId) => (
    typeof progressId === "string" && progressIdPattern.test(progressId)
);

const pruneExpiredProgress = () => {
    const now = Date.now();
    for (const [progressId, progress] of progressById) {
        if (progress.expiresAt <= now) {
            progressById.delete(progressId);
        }
    }
};

export const startAgentProgress = (progressId) => {
    if (!isValidProgressId(progressId)) return;
    pruneExpiredProgress();
    progressById.set(progressId, {
        activity: "Analyzing your request",
        done: false,
        expiresAt: Date.now() + progressTtlMs,
    });
};

export const updateAgentProgress = (progressId, activity) => {
    if (!isValidProgressId(progressId) || typeof activity !== "string" || !activity.trim()) return;
    const current = progressById.get(progressId);
    if (!current || current.done) return;
    progressById.set(progressId, {
        activity: activity.trim(),
        done: false,
        expiresAt: Date.now() + progressTtlMs,
    });
};

export const completeAgentProgress = (progressId) => {
    if (!isValidProgressId(progressId)) return;
    const current = progressById.get(progressId);
    if (!current) return;
    progressById.set(progressId, {
        activity: "Finishing up",
        done: true,
        expiresAt: Date.now() + progressTtlMs,
    });
};

export const getAgentProgress = (progressId) => {
    if (!isValidProgressId(progressId)) return null;
    pruneExpiredProgress();
    const progress = progressById.get(progressId);
    return progress
        ? { activity: progress.activity, done: progress.done }
        : null;
};
