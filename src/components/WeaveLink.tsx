type Props = {
  text: string;
  target: string;
  onOpen: (name: string) => void;
};

function WeaveLink({
  text,
  target,
  onOpen,
}: Props) {

  function handleClick() {

    console.log(
      "🕸️ The Weave was touched:",
      {
        display: text,
        target: target,
      }
    );


    onOpen(target);

  }


  return (
    <span
      className="weave-link"
      onClick={handleClick}
      role="button"
      tabIndex={0}

      onKeyDown={(event) => {
        if (
          event.key === "Enter" ||
          event.key === " "
        ) {
          handleClick();
        }
      }}
    >
      {text}
    </span>
  );

}

export default WeaveLink;