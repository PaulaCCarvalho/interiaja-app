import QRCode from "react-qr-code";

const QRCodeDisplay: React.FC<{ code: string; size?: number }> = ({
  code,
  size = 120,
}) => {
  const url = `${window.location.origin}/pin/${code}`;

  return (
    <QRCode
      key={code}
      value={url}
      size={size - 16}
      bgColor="#FFFFFF"
      fgColor="#000000"
    />
  );
};

export { QRCodeDisplay };
