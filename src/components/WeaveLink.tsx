type Props = {
  text: string;
  onOpen: (name: string) => void;
};

function WeaveLink({ text, onOpen }: Props) {
  return (
    <span
      className="weave-link"
      onClick={() => onOpen(text)}
    >
      {text}
    </span>
  );
}

export default WeaveLink;