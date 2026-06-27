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

  function handleClick(
  event?: React.MouseEvent
) {

  event?.stopPropagation();

  onOpen(target);

}


  return (
    <span
  className="weave-link"
  onClick={(event) =>
    handleClick(event)
  }
  onKeyDown={(event) => {

  event.stopPropagation();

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