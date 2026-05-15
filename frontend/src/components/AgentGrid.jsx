import AgentCard from "./AgentCard";

export const AgentGrid = ({ agents, onOpen }) => (
  <div
    data-testid="agent-grid"
    className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
  >
    {agents.map((a) => (
      <AgentCard key={a.id} agent={a} onOpen={onOpen} />
    ))}
  </div>
);

export default AgentGrid;
