type Props = {
  text: string;
  onOpen: (name: string) => void;
};

function WeaveLink({
  text,
  onOpen,
}: Props) {

  function handleClick() {

    console.log(
      "🕸️ The Weave was touched:",
      text
    );

    onOpen(text);

  }

  return (
    <span
      className="weave-link"
      onClick={handleClick}
      role="button"
      tabIndex={0}
    >
      {text}
    </span>
  );
}

export default WeaveLink;