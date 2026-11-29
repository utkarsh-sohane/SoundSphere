import axios from 'axios';
import { useState, useEffect } from 'react';
import UserForm from '../../components/UserForm';
import { useSelector } from 'react-redux';
import { FormPage } from '../../components/FormParts';

const UpdateUser = () => {
  const { userId } = useSelector((state) => state.userState);
  const [userInfo, setUserInfo] = useState(null);

  useEffect(() => {
    if (!userId) return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/current`)
      .then(res => setUserInfo(res.data))
      .catch(console.error);
  }, [userId]);

  return (
    <FormPage title="Edit profile">
      <div className="card p-6">
        {userInfo ? (
          <UserForm {...userInfo} />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="skeleton h-4 w-32" />
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-4 w-24 mt-4" />
            <div className="skeleton h-10 w-full" />
          </div>
        )}
      </div>
    </FormPage>
  );
};

export default UpdateUser;
